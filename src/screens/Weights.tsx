import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react';
import { data, gymDraftKey, restore, update, useS } from '../engine/store';
import { auth } from '../cloud/auth';
import { NO_REFERENCE, sendMoveRequest, youtubeLink } from '../cloud/requests';
import { addDays, fmtShort, isDate, todayStr, uid } from '../engine/dates';
import { deleteWeightLog, deletePlan, lastSets, liftHistory, liftsLogged, REST_CHOICES, restFor, savePlan, saveWeightLog, setCount, SPLITS, volumeOf } from '../engine/weights';
import { addMyLift, findLift, GEAR, GROUPS, KINDS, liftHow, liftLine, LIFTS, removeMyLift, searchLifts, WITH_VIDEO, type Gear, type Group, type Kind } from '../engine/lifts';
import { check, num } from '../engine/validate';
import { all, agreed, ask as askFirst, missing, riskOfLift } from '../engine/waivers';
import { RiskGate } from '../ui/Waiver';
import { hms, repsText, wIn, wOut } from '../engine/units';
import { createStore, readJSON, writeJSON } from '../engine/tiny';
import { toast } from '../ui/toast';
import { beep, setDoneSound, useAwake } from '../ui/sound';
import { DemoPlayer, NoVideo, PastList, Thumb } from '../ui/Demo';
import { ReferenceBox } from '../ui/Matches';
import { Bar, Btn, Chart, Empty, Field, Header, Icon, IconBtn, Sheet, go, usePaged } from '../ui/kit';
import type { LiftPlan, Units, WeightLog, WeightSet } from '../engine/types';

/** One set being logged. `last` is what was done last time: it shows greyed in the boxes and is used when the set is ticked with a box left empty. */
type Set_ = { reps: string; kg: string; done: boolean; last?: { reps: string; kg: string } };
type Row = { id: string; name: string; sets: Set_[]; lastDate?: string };
/** A session being logged. It is kept when the form is closed, so nothing is lost mid-workout. */
interface Draft { editId: string | null; day: string; title: string; rows: Row[]; rest: { end: number; total: number; name: string } | null }

const draft = createStore<Draft | null>(null);
let draftFor: string | null | undefined;
/** Loads the draft of whoever is signed in. Guests keep theirs only until the page reloads, like the rest of their data. */
function useDraft(): Draft | null {
  const who = data.use().who;
  if (draftFor !== who) { draftFor = who; draft.set(who ? readJSON<Draft | null>(gymDraftKey(who), null) : null); }
  return draft.use();
}
function setDraft(d: Draft | null) {
  const who = data.get().who;
  if (who) writeJSON(gymDraftKey(who), d);
  draft.set(d);
}

/** Drops an unfinished gym session, for “Clear all data”. */
export const clearGymDraft = () => setDraft(null);

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const show1 = (kg: number | null, u: Units) => (kg == null ? '' : String(wOut(kg, u)));
const blankSet = (last?: WeightSet, u?: Units): Set_ => ({ reps: '', kg: '', done: false, last: last && u ? { reps: last.reps == null ? '' : String(last.reps), kg: show1(last.kg, u) } : undefined });
/** A lift ready to log, with last time's sets waiting in the boxes. */
function rowFor(name: string, logs: WeightLog[], u: Units, skip?: string): Row {
  const last = lastSets(logs, name, skip);
  return { id: uid(), name, lastDate: last?.date, sets: last ? last.sets.map(s => blankSet(s, u)) : [blankSet(), blankSet(), blankSet()] };
}
/** Turns a saved log into editable rows, in the person's unit. */
function rowsOf(l: WeightLog, u: Units): Row[] {
  return l.entries.map(e => ({ id: e.id, name: e.name, sets: e.sets.map(s => ({ reps: s.reps == null ? '' : String(s.reps), kg: show1(s.kg, u), done: true })) }));
}
function newDraft(title: string, lifts: string[]): Draft {
  const { S } = data.get();
  return { editId: null, day: todayStr(), title, rows: lifts.map(n => rowFor(n, S.weights || [], S.settings.units)), rest: null };
}
const lastText = (s: Set_) => (s.last && (s.last.reps || s.last.kg) ? [s.last.reps, s.last.kg].filter(Boolean).join(' × ') : '');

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
  const one = (s: WeightSet) => [s.reps != null ? repsText(s.reps) : '', s.kg != null ? `${wOut(s.kg, u)} ${u.w}` : ''].filter(Boolean).join(' × ');
  const mine = how && lift && how.for === lift.n ? how : null;
  return (
    <Sheet open onClose={onClose} title={name}>
      {lift && <p className="small muted">{liftLine(lift)}</p>}
      <RiskGate kinds={riskOfLift(name)} onBack={onClose}>
      {lift?.fig ? <DemoPlayer id={lift.fig} label={lift.n} /> : <NoVideo />}
      {mine && mine.steps.length > 0 && <details open>
        <summary>How to do it</summary>
        <ol>{mine.steps.map((t, i) => <li key={i}>{t}</li>)}</ol>
        {mine.mistakes.length > 0 && <><p className="small muted">Common mistakes</p><ul>{mine.mistakes.map((t, i) => <li key={i}>{t}</li>)}</ul></>}
      </details>}
      {mine && !mine.steps.length && <p className="small muted">No written steps yet.</p>}
      <PastList rows={past.map(p => ({ date: p.date, text: p.sets.map(one).join(', ') }))} />
      {onAdd && <div className="actions"><Btn kind="pri" block onClick={() => onAdd(name)}><Icon n="plus" />Add to my session</Btn></div>}
      </RiskGate>
    </Sheet>
  );
}

/** The picture of a lift, or a plain tile that says there is none yet. */
function LiftPic({ name, onOpen }: { name: string; onOpen?: () => void }) {
  const fig = findLift(name)?.fig;
  if (fig) return <Thumb id={fig} onOpen={onOpen} />;
  return onOpen
    ? <button type="button" className="thumb own" aria-label={`About ${name}. No video yet`} onClick={onOpen}><Icon n="weight" /></button>
    : <span className="thumb own" aria-hidden="true"><Icon n="weight" /></span>;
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
  const [kind, setKind] = useState<Kind | null>(null);
  const [video, setVideo] = useState(false);
  const [more, setMore] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [info, setInfo] = useState<string | null>(null);
  const [ref, setRef] = useState(NO_REFERENCE);
  const [refErr, setRefErr] = useState('');
  const name = q.trim();
  const mineAll = S.myLifts || [];
  const mine = mineAll.filter(m => !name || m.toLowerCase().includes(name.toLowerCase()));
  const hits = group === 'mine' ? [] : searchLifts(q, { group, gear, kind, video });
  const showMine = (group === 'mine' || (!group && !gear && !kind && !video && !!name)) ? mine : [];
  const none = name.length >= 3 && !hits.length && !mine.some(m => m.toLowerCase() === name.toLowerCase()) && !findLift(name);
  const reset = (f: () => void) => { f(); setShown(PAGE); };
  const chip = <T,>(on: boolean, label: string, f: () => void, key?: T) => <button key={String(key ?? label)} type="button" className={`chip${on ? ' on' : ''}`} aria-pressed={on} onClick={() => reset(f)}>{label}</button>;

  const addMissing = () => {
    if (signedIn && ref.link.trim() && !youtubeLink(ref.link)) { setRefErr('That isn’t a YouTube video link. Paste the link to one video, or clear the box.'); return; }
    let added = false;
    update(s => { added = addMyLift(s, name); });
    if (signedIn) void sendMoveRequest(name, 'weights', ref).then(r => toast(r.ok ? `“${name}” added. We’ve been sent it and will work on a video.` : `“${name}” added to your lifts, but the request didn’t send: ${r.error}`, { error: !r.ok }));
    else toast(added ? `“${name}” added to your lifts.` : `“${name}” is already in your lifts.`);
    setRef(NO_REFERENCE); setRefErr(''); setQ('');
    onPick(name);
  };
  const forget = (m: string) => { const prev = update(s => removeMyLift(s, m)); toast(`“${m}” removed from your lifts.`, { undo: () => restore(prev) }); };

  return (
    <div className="lifts">
      <Field label="Find an exercise">{id => <input id={id} className="inp" type="search" maxLength={60} autoComplete="off" placeholder="e.g. bench press, medicine ball, glutes" value={q} onChange={e => reset(() => setQ(e.target.value))} />}</Field>
      <div className="chips" role="group" aria-label="Body part">
        {chip(!group, 'All', () => setGroup(null))}
        {GROUPS.map(([g, n]) => chip(group === g, n, () => setGroup(group === g ? null : g), g))}
        {mineAll.length > 0 && chip(group === 'mine', 'My lifts', () => { setGroup(group === 'mine' ? null : 'mine'); setGear(null); setKind(null); setVideo(false); })}
      </div>
      {group !== 'mine' && <>
        <div className="chips" role="group" aria-label="Sort by">
          {chip(video, 'Has a video', () => setVideo(!video))}
          {chip(more || !!gear || !!kind, gear || kind ? 'Equipment and type ·' : 'Equipment and type', () => setMore(!more))}
        </div>
        {more && <>
          <div className="chips" role="group" aria-label="Equipment">{GEAR.map(([g, n]) => chip(gear === g, n, () => setGear(gear === g ? null : g), g))}</div>
          <div className="chips" role="group" aria-label="Type of training">{KINDS.map(([k, n]) => chip(kind === k, n, () => setKind(kind === k ? null : k), k))}</div>
        </>}
      </>}
      <p className="small muted" data-count>{group === 'mine' ? `${mine.length} of your own` : `${hits.length} ${hits.length === 1 ? 'exercise' : 'exercises'}`}</p>
      {(hits.length > 0 || showMine.length > 0) && <ul className="list liftlist">
        {showMine.map(m => (
          <li key={`mine-${m}`} className="liftrow">
            <LiftPic name={m} />
            <button type="button" className="liftpick" onClick={() => onPick(m)}><span className="grow"><b>{m}</b><span className="small muted">Your lift · no video yet</span></span><Icon n={pickIcon} size={16} /></button>
            <IconBtn n="trash" label={`Remove ${m} from my lifts`} onClick={() => forget(m)} />
          </li>
        ))}
        {hits.slice(0, shown).map(l => (
          <li key={l.n} className="liftrow">
            <LiftPic name={l.n} onOpen={pickIcon === 'plus' ? () => setInfo(l.n) : undefined} />
            <button type="button" className="liftpick" onClick={() => onPick(l.n)}><span className="grow"><b>{l.n}</b><span className="small muted">{liftLine(l)}{l.fig ? '' : ' · no video yet'}</span></span><Icon n={pickIcon} size={16} /></button>
          </li>
        ))}
      </ul>}
      {hits.length > shown && <Btn block onClick={() => setShown(shown + PAGE)}>Show more</Btn>}
      {none && <section className="card">
        <p className="note info">We don’t have “{name}” yet.</p>
        <p className="small muted">{signedIn ? 'Add it to your lifts and log it now. It is also sent to us, so we can build its video and how-to for everyone.' : 'Add it to your lifts and log it now. Sign in to send it to us so we can build its video.'}</p>
        {signedIn && <ReferenceBox value={ref} onChange={r => { setRef(r); setRefErr(''); }} error={refErr} />}
        <Btn kind="pri" block onClick={addMissing}><Icon n="plus" />{signedIn ? `Add “${name}” and send it` : `Add “${name}”`}</Btn>
      </section>}
      {info && <LiftSheet name={info} onClose={() => setInfo(null)} />}
    </div>
  );
}

/** The countdown between sets. It sits at the bottom of the form and rings when time is up. */
function RestBar({ rest, onChange }: { rest: NonNullable<Draft['rest']>; onChange: (r: Draft['rest']) => void }) {
  const S = useS();
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, []);
  useAwake(true);
  const left = rest.end - now;
  useEffect(() => {
    if (left > 0) return;
    // A timer that ran out while the app was closed is cleared quietly.
    if (left > -5000) {
      if (S.settings.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate?.([200, 100, 200]);
      if (S.settings.sound) beep(S.settings.volume);
      toast('Rest is over. Next set.');
    }
    onChange(null);
  }, [left <= 0]);
  const shift = (sec: number) => onChange({ ...rest, end: Math.max(Date.now() + 1000, rest.end + sec * 1000), total: Math.max(1, rest.total + sec) });
  return (
    <section className="restbar" aria-label="Rest timer">
      <div className="row between">
        <span><span className="eyebrow">Rest</span> <span className="small muted">after {rest.name}</span></span>
        <b className="num timer" role="timer" aria-live="off">{hms(Math.max(0, Math.ceil(left / 1000)))}</b>
      </div>
      <Bar value={Math.max(0, rest.total - left / 1000)} max={rest.total} label="Rest elapsed" />
      <div className="grid3">
        <Btn small onClick={() => shift(-15)} aria-label="15 seconds less">−15 s</Btn>
        <Btn small onClick={() => shift(15)} aria-label="15 seconds more">+15 s</Btn>
        <Btn small kind="pri" onClick={() => onChange(null)}>Skip rest</Btn>
      </div>
    </section>
  );
}

/** The one field of a set that needs fixing, and why. */
interface Bad { row: string; set: number; field: 'reps' | 'kg'; msg: string }
/** Checks one set as typed. A set that counts has at least 1 rep; the weight can be left out. */
function wrongSet(reps: string, kg: string, u: Units): Pick<Bad, 'field' | 'msg'> | null {
  const r = check('reps', num(reps)); if (r) return { field: 'reps', msg: r };
  if (!kg.trim()) return null;
  const n = num(kg), w = n == null ? null : wIn(n, u);
  if (w == null) return { field: 'kg', msg: 'Enter a number for weight.' };
  return w < 0 || w > 1000 ? { field: 'kg', msg: `Weight must be between 0 and ${u.w === 'lb' ? '2,200 lb' : '1,000 kg'}.` } : null;
}
const setId = (row: string, j: number, field: string) => `s-${row}-${j}-${field}`;

/** The session form. Each lift shows last time's sets; tick a set when it's done and the rest timer starts. */
function LogSheet({ d, onClose }: { d: Draft; onClose: () => void }) {
  const S = useS(), u = S.settings.units;
  const [err, setErr] = useState<string | null>(null);
  const [bad, setBad] = useState<Bad | null>(null);
  const [dayErr, setDayErr] = useState<string | null>(null);
  const [picking, setPicking] = useState(!d.editId && !d.rows.length);
  const [info, setInfo] = useState<string | null>(null);
  const rows = d.rows;
  const patch = (p: Partial<Draft>) => setDraft({ ...draft.get()!, ...p });
  const setRows = (f: (rs: Row[]) => Row[]) => patch({ rows: f(draft.get()!.rows) });

  const patchSet = (i: number, j: number, p: Partial<Set_>) => setRows(rs => rs.map((r, k) => (k !== i ? r : { ...r, sets: r.sets.map((x, m) => (m === j ? { ...x, ...p } : x)) })));
  const addSet = (i: number) => setRows(rs => rs.map((r, k) => {
    if (k !== i) return r;
    const prev = r.sets[r.sets.length - 1];
    const last = prev ? { reps: prev.reps || prev.last?.reps || '', kg: prev.kg || prev.last?.kg || '' } : undefined;
    return { ...r, sets: [...r.sets, { reps: '', kg: '', done: false, last }] };
  }));
  const removeSet = (i: number, j: number) => setRows(rs => rs.map((r, k) => (k === i && r.sets.length > 1 ? { ...r, sets: r.sets.filter((_, m) => m !== j) } : r)));
  const removeRow = (i: number) => setRows(rs => rs.filter((_, k) => k !== i));
  const pick = (name: string) => askFirst(riskOfLift(name), () => {
    setRows(rs => (rs.some(r => r.name.toLowerCase() === name.toLowerCase()) ? rs : [...rs, rowFor(name, S.weights || [], u, d.editId || undefined)]));
    setPicking(false); setErr(null);
  });
  /** Shows what is wrong with a set under its field and puts the cursor there. False when the set is fine. */
  const wrong = (row: string, set: number, reps: string, kg: string) => {
    const w = wrongSet(reps, kg, u);
    setBad(w && { row, set, ...w });
    if (w) document.getElementById(setId(row, set, w.field))?.focus();
    return !!w;
  };
  /** Ticking a set fills empty boxes from last time and starts the rest for that lift. */
  const tick = (i: number, j: number) => {
    const r = rows[i], x = r.sets[j];
    if (x.done) { patchSet(i, j, { done: false }); return; }
    const reps = x.reps || x.last?.reps || '', kg = x.kg || x.last?.kg || '';
    if (wrong(r.id, j, reps, kg)) return;
    setErr(null);
    if (S.settings.sound) setDoneSound(S.settings.volume);
    const sec = restFor(S, r.name), cur = draft.get()!;
    setDraft({ ...cur, rows: cur.rows.map((row, k) => (k !== i ? row : { ...row, sets: row.sets.map((s, m) => (m === j ? { ...s, reps, kg, done: true } : s)) })), rest: sec > 0 ? { end: Date.now() + sec * 1000, total: sec, name: r.name } : null });
  };
  const setRest = (name: string, sec: number) => update(s => { s.liftRest = { ...(s.liftRest || {}), [name.toLowerCase()]: sec }; });

  const save = (e: FormEvent) => {
    e.preventDefault();
    const dErr = !isDate(d.day) ? 'Choose a date.' : d.day > todayStr() ? 'The date can’t be in the future.' : null;
    setDayErr(dErr);
    const entries = [];
    for (const r of rows) {
      // A set counts when it was ticked, or when something was typed into it.
      const counts = (x: Set_) => x.done || !!x.reps.trim() || !!x.kg.trim();
      if (r.sets.some((x, j) => counts(x) && wrong(r.id, j, x.reps, x.kg))) { setErr(null); return; }
      const sets = r.sets.filter(counts).map(x => { const kgIn = num(x.kg); return { reps: num(x.reps), kg: kgIn == null ? null : Math.round(wIn(kgIn, u) * 100) / 100 }; });
      if (!sets.length) continue;
      entries.push({ id: r.id, name: r.name.trim().slice(0, 60), sets });
    }
    if (!entries.length) { setErr(rows.length ? 'Tick the sets you did, or type the reps.' : 'Add a lift first.'); return; }
    setErr(null); setBad(null);
    if (dErr) return;
    const log: WeightLog = { id: d.editId || uid(), date: d.day, title: d.title.trim().slice(0, 40) || 'Gym session', entries };
    update(st => saveWeightLog(st, log));
    setDraft(null);
    toast(d.editId ? 'Changes saved.' : `Session saved: ${entries.length} ${entries.length === 1 ? 'lift' : 'lifts'}, ${plural(entries.reduce((n, x) => n + x.sets.length, 0), 'set')}.`);
    onClose();
  };
  const remove = () => {
    const prev = update(st => deleteWeightLog(st, d.editId!));
    setDraft(null);
    toast('Gym session deleted.', { undo: () => restore(prev) });
    onClose();
  };
  const discard = () => { setDraft(null); onClose(); };
  const keep = () => {
    const lifts = rows.map(r => r.name), name = d.title.trim().slice(0, 40);
    if (!name || name === 'Gym session') { setErr('Give the session a name at the top first, like “Push day”. That becomes the workout’s name.'); return; }
    if (!lifts.length) { setErr('Add a lift first.'); return; }
    const old = (S.liftPlans || []).find(p => p.name.toLowerCase() === name.toLowerCase());
    update(s => savePlan(s, { id: old?.id || uid(), name, lifts }));
    setErr(null);
    toast(old ? `“${name}” updated in My workouts.` : `“${name}” saved to My workouts.`);
  };

  const unit = u.w;
  return (
    <Sheet open onClose={onClose} title={d.editId ? 'Edit gym session' : 'Gym session'}>
      <form onSubmit={save} noValidate className={d.rest ? 'resting' : ''}>
        <Field label="Session name" hint="optional">{(id) => <input id={id} className="inp" maxLength={40} placeholder="e.g. Push day" value={d.title} onChange={e => patch({ title: e.target.value })} />}</Field>
        <Field label="Date" error={dayErr}>{(id, x) => <input id={id} aria-describedby={x} className="inp" type="date" max={todayStr()} value={d.day} onChange={e => patch({ day: e.target.value })} />}</Field>
        {rows.map((r, i) => {
          const lift = findLift(r.name), rest = restFor(S, r.name);
          return (
            <section key={r.id} className="card liftcard" aria-label={r.name}>
              <div className="row between">
                <LiftPic name={r.name} onOpen={() => setInfo(r.name)} />
                <span className="grow"><b>{r.name}</b><span className="small muted">{r.lastDate ? `Last time: ${fmtShort(r.lastDate)}` : lift ? liftLine(lift) : 'Your lift'}</span></span>
                <IconBtn n="trash" label={`Remove ${r.name}`} onClick={() => removeRow(i)} />
              </div>
              <div className="row small muted setrow" aria-hidden="true"><span className="setno">Set</span><span className="grow">Reps</span><span className="grow">Weight ({unit})</span><span className="setx">Done</span><span className="setx" /></div>
              {r.sets.map((x, j) => { const e = bad?.row === r.id && bad.set === j ? bad : null, inp = (f: Bad['field']) => ({ id: setId(r.id, j, f), 'aria-invalid': e?.field === f || undefined, 'aria-describedby': e?.field === f ? setId(r.id, j, 'err') : undefined }); return <Fragment key={j}>
                <div className={`row setrow${x.done ? ' done' : ''}`}>
                  <span className="num setno">{j + 1}</span>
                  <input {...inp('reps')} className="inp num grow" inputMode="numeric" aria-label={`${r.name} set ${j + 1} reps`} placeholder={x.last?.reps || 'reps'} value={x.reps} onChange={e => { setBad(null); patchSet(i, j, { reps: e.target.value }); }} />
                  <input {...inp('kg')} className="inp num grow" inputMode="decimal" aria-label={`${r.name} set ${j + 1} weight in ${unit}`} placeholder={x.last?.kg || unit} value={x.kg} onChange={e => { setBad(null); patchSet(i, j, { kg: e.target.value }); }} />
                  <button type="button" className={`tick${x.done ? ' on' : ''}`} aria-pressed={x.done} aria-label={`${r.name} set ${j + 1} done${lastText(x) && !x.done ? `. Last time ${lastText(x)}` : ''}`} onClick={() => tick(i, j)}><Icon n="check" /></button>
                  <IconBtn n="x" label={`Remove set ${j + 1} of ${r.name}`} onClick={() => { setBad(null); removeSet(i, j); }} />
                </div>
                {e && <p className="err" id={setId(r.id, j, 'err')} role="alert">{e.msg}</p>}
              </Fragment>; })}
              <div className="row between wrap liftfoot">
                <Btn small onClick={() => addSet(i)}><Icon n="plus" size={16} />Add set</Btn>
                <label className="restpick small muted">Rest
                  <select className="inp" aria-label={`Rest after each set of ${r.name}`} value={rest} onChange={e => setRest(r.name, +e.target.value)}>
                    {[...new Set([...REST_CHOICES, rest])].sort((a, b) => a - b).map(s => <option key={s} value={s}>{s ? hms(s) : 'Off'}</option>)}
                  </select>
                </label>
              </div>
            </section>
          );
        })}
        <Btn block onClick={() => setPicking(true)}><Icon n="plus" />Add a lift</Btn>
        {!d.editId && rows.length > 0 && <Btn block onClick={keep}><Icon n="weight" />Save as one of my workouts</Btn>}
        {err && <p className="err" role="alert">{err}</p>}
        <div className="actions">
          {d.editId ? <Btn kind="danger" onClick={remove}>Delete</Btn> : <Btn kind="danger" onClick={discard}>Discard</Btn>}
          <Btn kind="pri" block type="submit">{d.editId ? 'Save changes' : 'Finish and save'}</Btn>
        </div>
        {d.rest && <RestBar rest={d.rest} onChange={r => patch({ rest: r })} />}
      </form>
      <Sheet open={picking} onClose={() => setPicking(false)} title="Add a lift"><LiftBrowser onPick={pick} pickIcon="plus" /></Sheet>
      {info && <LiftSheet name={info} onClose={() => setInfo(null)} />}
    </Sheet>
  );
}

/** Build or change a saved workout: a name and its lifts in order. */
function PlanSheet({ plan, onClose }: { plan: LiftPlan | null; onClose: () => void }) {
  const [name, setName] = useState(plan?.name || '');
  const [lifts, setLifts] = useState<string[]>(plan?.lifts || []);
  const [picking, setPicking] = useState(!plan);
  const [err, setErr] = useState<string | null>(null);
  const move = (i: number, by: number) => setLifts(ls => { const n = [...ls], j = i + by; if (j < 0 || j >= n.length) return ls; [n[i], n[j]] = [n[j], n[i]]; return n; });
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setErr('Give the workout a name, like “Push day”.'); return; }
    if (!lifts.length) { setErr('Add at least one lift.'); return; }
    update(s => savePlan(s, { id: plan?.id || uid(), name: name.trim().slice(0, 40), lifts }));
    toast(plan ? 'Workout saved.' : `“${name.trim()}” saved. Start it any time from My workouts.`);
    onClose();
  };
  const remove = () => { const prev = update(s => deletePlan(s, plan!.id)); toast(`“${plan!.name}” deleted.`, { undo: () => restore(prev) }); onClose(); };
  return (
    <Sheet open onClose={onClose} title={plan ? 'Edit workout' : 'Build a workout'}>
      <form onSubmit={save} noValidate>
        <Field label="Workout name">{id => <input id={id} className="inp" maxLength={40} placeholder="e.g. Push day" value={name} onChange={e => { setName(e.target.value); setErr(null); }} />}</Field>
        {lifts.length > 0 && <ol className="list liftlist">
          {lifts.map((n, i) => (
            <li key={n} className="liftrow">
              <LiftPic name={n} />
              <span className="grow"><b>{n}</b></span>
              <IconBtn n="up" label={`Move ${n} up`} disabled={i === 0} onClick={() => move(i, -1)} />
              <IconBtn n="down" label={`Move ${n} down`} disabled={i === lifts.length - 1} onClick={() => move(i, 1)} />
              <IconBtn n="trash" label={`Remove ${n}`} onClick={() => setLifts(ls => ls.filter(x => x !== n))} />
            </li>
          ))}
        </ol>}
        <Btn block onClick={() => setPicking(true)}><Icon n="plus" />Add a lift</Btn>
        <p className="small muted">Each time you start this workout, every lift opens with the reps and weight you did last time.</p>
        {err && <p className="err" role="alert">{err}</p>}
        <div className="actions">
          {plan && <Btn kind="danger" onClick={remove}>Delete</Btn>}
          <Btn kind="pri" block type="submit">Save workout</Btn>
        </div>
      </form>
      <Sheet open={picking} onClose={() => setPicking(false)} title="Add a lift"><LiftBrowser onPick={n => askFirst(riskOfLift(n), () => { setLifts(ls => (ls.includes(n) ? ls : [...ls, n].slice(0, 20))); setPicking(false); setErr(null); })} pickIcon="plus" /></Sheet>
    </Sheet>
  );
}

/** Set by the library to open the session form with one lift added. */
let pending: string | null = null;

/** Every exercise, to search and browse. */
export function WeightsLibrary() {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <main className="screen acc-weights">
      <Header title="Exercise library" sub={WITH_VIDEO === LIFTS.length ? `${LIFTS.length} exercises, each with a moving video.` : `${LIFTS.length} exercises. ${WITH_VIDEO} have a moving video so far.`} back={() => go('/weights')} />
      <LiftBrowser onPick={setOpen} pickIcon="chev" />
      <LiftSheet name={open} onClose={() => setOpen(null)} onAdd={n => { pending = n; setOpen(null); go('/weights'); }} />
    </main>
  );
}

const risksOf = (d: Draft) => all(...d.rows.map(r => riskOfLift(r.name)));
const FEATURED = ['g_bench_press', 'g_squat', 'g_deadlift', 'g_lat_pulldown'];

export default function WeightsScreen() {
  const S = useS();
  const u = S.settings.units;
  const logs = S.weights || [], plans = S.liftPlans || [];
  const d = useDraft(), said = agreed.use();
  const [open, setOpen] = useState(false);
  const [plan, setPlan] = useState<LiftPlan | null | 'new'>(null);
  const [pick, setPick] = useState('');
  const [ask, setAsk] = useState<Draft | null>(null);
  const today = todayStr();
  const first = useRef(true);

  /** Starts a session. A session already in progress is never thrown away without asking. */
  const start = (next: Draft) => askFirst(risksOf(next), () => {
    const cur = draft.get();
    if (cur && cur.rows.some(r => r.sets.some(s => s.done || s.reps || s.kg))) { setAsk(next); return; }
    setDraft(next); setOpen(true);
  });
  useEffect(() => {
    if (!first.current) return; first.current = false;
    if (!pending) return;
    const name = pending; pending = null;
    askFirst(riskOfLift(name), () => {
      const cur = draft.get();
      if (cur) { if (!cur.rows.some(r => r.name.toLowerCase() === name.toLowerCase())) setDraft({ ...cur, rows: [...cur.rows, rowFor(name, logs, u, cur.editId || undefined)] }); setOpen(true); }
      else start(newDraft('Gym session', [name]));
    });
  }, []);

  const names = liftsLogged(logs);
  const lift = names.includes(pick) ? pick : names[0] || '';
  const hist = lift ? liftHistory(logs, lift) : [];
  const weekAgo = addDays(today, -6);
  const thisWeek = logs.filter(l => l.date >= weekAgo && l.date <= today).length;
  const sorted = [...logs].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const [rows, more] = usePaged(sorted);
  const show = (kg: number) => `${wOut(kg, u)} ${u.w}`;
  const doneSets = d ? d.rows.reduce((n, r) => n + r.sets.filter(s => s.done).length, 0) : 0;

  return (
    <main className="screen acc-weights">
      <Header section title="Weights" sub="Gym sessions with rest timers, your own workouts and last time’s numbers." />
      {d && !open && <section className="card">
        <h2>{d.editId ? 'You were editing a session' : 'Session in progress'}</h2>
        <p className="small muted">{d.title || 'Gym session'} · {d.rows.length} {d.rows.length === 1 ? 'lift' : 'lifts'} · {doneSets} {doneSets === 1 ? 'set' : 'sets'} done</p>
        <div className="actions"><Btn kind="danger" onClick={() => setDraft(null)}>Discard</Btn><Btn kind="pri" block onClick={() => setOpen(true)}><Icon n="play" />Continue</Btn></div>
      </section>}

      <div className="row between"><h2>My workouts</h2><Btn small onClick={() => setPlan('new')}><Icon n="plus" size={16} />Build a workout</Btn></div>
      {plans.length > 0 ? <ul className="list liftlist">
        {plans.map(p => (
          <li key={p.id} className="liftrow">
            <LiftPic name={p.lifts[0]} />
            <button type="button" className="liftpick" aria-label={`Start ${p.name}`} onClick={() => start(newDraft(p.name, p.lifts))}><span className="grow"><b>{p.name}</b><span className="small muted">{p.lifts.length} {p.lifts.length === 1 ? 'lift' : 'lifts'} · {p.lifts.slice(0, 3).join(', ')}{p.lifts.length > 3 ? '…' : ''}</span></span><Icon n="play" size={16} /></button>
            <IconBtn n="edit" label={`Edit ${p.name}`} onClick={() => setPlan(p)} />
          </li>
        ))}
      </ul> : <p className="small muted lead">Build a workout once and start it with one tap. It opens with the reps and weight you did last time.</p>}

      <h2>Quick start</h2>
      <div className="chips" role="group" aria-label="Start a ready-made session">
        {SPLITS.map(sp => <button key={sp.name} type="button" className="chip" onClick={() => start(newDraft(sp.name, sp.lifts))}>{sp.name}</button>)}
      </div>
      <div className="actions">
        <Btn kind="pri" block onClick={() => start(newDraft('Gym session', []))}><Icon n="plus" />Start an empty session</Btn>
      </div>

      <section className="card">
        <h2>Exercise library</h2>
        <p className="muted small">{LIFTS.length} exercises to search by body part, equipment and type of training. Can’t find one? Add it and it is sent to us to build.</p>
        <div className="libpics" aria-hidden="true">{FEATURED.map(id => <Thumb key={id} id={id} />)}</div>
        <Btn block onClick={() => go('/weights/library')}><Icon n="search" />Browse the library</Btn>
      </section>

      {logs.length > 0 && <p className="small muted num">{plural(logs.length, 'session')} · {thisWeek} in the last 7 days</p>}

      {names.length > 0 && <section className="card">
        <div className="row between wrap">
          <h2>Trend</h2>
          <select className="inp" aria-label="Lift shown" value={lift} onChange={e => setPick(e.target.value)}>
            {names.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        {hist.length >= 2
          ? <Chart points={hist.map(h => ({ label: fmtShort(h.date), y: wOut(h.kg, u), tip: `${fmtShort(h.date)} · ${show(h.kg)}` }))}
              summary={`${plural(hist.length, 'session')} of ${lift}. Heaviest load went from ${show(hist[0].kg)} to ${show(hist[hist.length - 1].kg)}.`} />
          : <Empty text={hist.length === 1 ? `One session of ${lift} with weight so far. Log it again to see a trend.` : `No weight logged for ${lift} yet.`} />}
      </section>}

      {sorted.length > 0 && <>
        <h2>History</h2>
        <ul className="list">
          {rows.map(l => (
            <li key={l.id}>
              <button type="button" onClick={() => start({ editId: l.id, day: l.date, title: l.title, rows: rowsOf(l, u), rest: null })} aria-label={`Edit ${l.title} on ${fmtShort(l.date)}`}>
                <span className="grow">
                  <b>{l.title} · {fmtShort(l.date)}</b>
                  <span className="small muted num">{l.entries.length} {l.entries.length === 1 ? 'lift' : 'lifts'} · {setCount(l)} {setCount(l) === 1 ? 'set' : 'sets'}{volumeOf(l) ? ` · ${Math.round(wOut(volumeOf(l), u)).toLocaleString('en-US')} ${u.w} lifted` : ''}</span>
                </span>
                <Icon n="edit" />
              </button>
            </li>
          ))}
        </ul>
        {more}
      </>}

      {d && open && (missing(risksOf(d), said).length
        ? <Sheet open onClose={() => setOpen(false)} title={d.title || 'Gym session'}><p className="small muted">Your session is kept.</p><RiskGate kinds={risksOf(d)} onBack={() => setOpen(false)}>{null}</RiskGate></Sheet>
        : <LogSheet d={d} onClose={() => setOpen(false)} />)}
      {plan && <PlanSheet key={plan === 'new' ? 'new' : plan.id} plan={plan === 'new' ? null : plan} onClose={() => setPlan(null)} />}
      <Sheet open={!!ask} onClose={() => setAsk(null)} title="You have a session in progress">
        <p>Starting another one throws away the sets you ticked in “{d?.title || 'Gym session'}”.</p>
        <div className="actions">
          <Btn onClick={() => { setAsk(null); setOpen(true); }}>Continue it</Btn>
          <Btn kind="danger" block onClick={() => { setDraft(ask); setAsk(null); setOpen(true); }}>Throw it away and start new</Btn>
        </div>
      </Sheet>
    </main>
  );
}
