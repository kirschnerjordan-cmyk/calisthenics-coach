import { useCallback, useEffect, useState } from 'react';
import { data, restore, update, useS } from '../engine/store';
import { AREAS, MORE_STRETCHES, ROUTINES, STRETCHES, WAKERS, areaRoutine, areaRouteId, doseOf, findStretch, minutesOf, needsWeight, routineOf, sideName, steps, stretchStreak, type RoutineId, type Step, type Stretch, type StretchDone } from '../engine/stretch';
import { todayStr, uid } from '../engine/dates';
import { fmtW, hms, repsText, wIn, wOut } from '../engine/units';
import { check, num } from '../engine/validate';
import { xpOf } from '../engine/xp';
import { Bar, Btn, Field, Header, Icon, IconBtn, Sheet, go, useNow } from '../ui/kit';
import { toast } from '../ui/toast';
import { stretchDemo } from '../engine/demo';
import { ReferenceBox, useLookup } from '../ui/Matches';
import { auth } from '../cloud/auth';
import { NO_REFERENCE, sendMoveRequest, youtubeLink } from '../cloud/requests';
import { DemoPlayer, NoVideo, PastList, Thumb } from '../ui/Demo';
import { confetti } from '../ui/confetti';
import { HistorySheet } from '../ui/History';
import { UpNext } from '../ui/UpNext';
import { Stopwatch } from '../ui/Stopwatch';
import { Stepper } from './Workout';
import { beep, setDoneSound, useAwake } from '../ui/sound';
import { all, agreed, missing, riskOfMove } from '../engine/waivers';
import { RiskGate } from '../ui/Waiver';
import { RoutineSheet } from './RoutineSheet';

/** Marks today as a stretch day and notes each stretch done, for its history. Returns the XP that earned. */
export function markStretched(done: Step[] = []): number {
  const t = todayStr(), before = xpOf(data.get().S);
  update(s => {
    if (!s.stretch.includes(t)) s.stretch = [...s.stretch, t].sort().slice(-400);
    const today = new Map<string, StretchDone>();
    for (const x of done) {
      const e = today.get(x.s.id) || { date: t, id: x.s.id, sec: x.reps ? undefined : x.sec, reps: x.reps, sets: 0, kg: s.stretchKg[x.s.id] };
      e.sets++; if (x.reps) e.each = [...(e.each || []), x.reps];
      today.set(x.s.id, e);
    }
    s.stretchLog = [...s.stretchLog.filter(e => e.date !== t || !today.has(e.id)), ...today.values()].slice(-600);
  });
  return xpOf(data.get().S) - before;
}

/** A stretch's picture, or a plain icon for the person's own when its name doesn't say what it is. */
export const StretchPic = ({ id, n, fig }: { id: string; n: string; fig?: string }) => { const d = stretchDemo(id, n, fig); return d ? <Thumb id={d.id} /> : <span className="thumb own" aria-hidden="true"><Icon n="stretch" size={24} /></span>; };

function StretchList({ ids }: { ids: string[] }) {
  const S = useS();
  const [open, setOpen] = useState<string | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const shown = open ? findStretch(open, S.myStretches) : undefined;
  return (
    <>
      <ol className="stretchlist">
        {ids.map((id, i) => { const s = findStretch(id, S.myStretches); return s && (
          <li key={`${id}-${i}`}><button type="button" className="stretchrow" onClick={() => setOpen(id)}>
            <StretchPic id={id} n={s.n} fig={s.fig} /><b className="grow">{s.n}</b>
            <span className="muted small num">{doseOf(s)}{S.stretchKg[id] ? ` · ${fmtW(S.stretchKg[id], S.settings.units)}` : ''}</span><Icon n="chev" size={16} />
          </button></li>
        ); })}
      </ol>
      {shown && <StretchSheet s={shown} onClose={close} />}
    </>
  );
}

/** One stretch, shown the same way as an exercise: the figure, the how-to, the weight used and the history. */
function StretchSheet({ s, onClose }: { s: Stretch; onClose: () => void }) {
  const S = useS();
  const u = S.settings.units, kg = S.stretchKg[s.id];
  const [w, setW] = useState(kg ? String(wOut(kg, u)) : '');
  const [err, setErr] = useState<string | null>(null);
  const demo = stretchDemo(s.id, s.n, s.fig);
  // Moves added before the exercise list existed have no steps saved, so they are looked up by name.
  const look = useLookup(s.id.startsWith('my_') && !s.how?.length ? s.n : '', true);
  const how = s.how?.length ? s.how : look?.found?.how;
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const v = w.trim() ? num(w) : 0, inKg = v ? wIn(v, u) : 0;
    const bad = v === 0 ? null : check('kg', v == null ? null : inKg, u);
    setErr(bad);
    if (bad) return;
    update(x => { if (inKg) x.stretchKg[s.id] = inKg; else delete x.stretchKg[s.id]; });
    toast(inKg ? 'Weight saved.' : 'Weight removed.');
  };
  const rows = S.stretchLog.filter(e => e.id === s.id).slice(-10).reverse()
    .map(e => ({ date: e.date, text: [e.each?.some(n => n !== e.each![0]) ? repsText(e.each.join(', ')) : `${e.sets} × ${e.reps ? repsText(e.each?.[0] ?? e.reps) : `${e.sec} s`}`, e.kg ? fmtW(e.kg, u) : ''].filter(Boolean).join(' · ') }));
  return (
    <Sheet open onClose={onClose} title={s.n}><RiskGate kinds={riskOf(s)} onBack={onClose}>
      {demo ? <DemoPlayer id={demo.id} label={s.n} /> : <NoVideo />}
      <p className="target">{doseOf(s)}</p>
      {s.cue && <p>{s.cue}</p>}
      {how?.length ? <details open={!s.cue}><summary>How to do it</summary><ol>{how.map((t, i) => <li key={i}>{t}</li>)}</ol></details> : null}
      <form onSubmit={save} noValidate>
        <Field label={`Weight (${u.w})`} hint="leave blank for none" error={err}>{(id, d) => <div className="with-unit">
          <input id={id} aria-describedby={d} className="inp num" inputMode="decimal" value={w} onChange={e => setW(e.target.value)} /><Btn type="submit">Save weight</Btn>
        </div>}</Field>
      </form>
      <PastList rows={rows} />
    </RiskGate></Sheet>
  );
}

/** The stretching section: the person's own routines, then stretching by body part or muscle. */
export default function StretchHome() {
  const S = useS();
  const [body, setBody] = useState<RoutineId | null>(null); // full, upper or lower body; picking one clears the muscles
  const [edit, setEdit] = useState<string | null>(null); // routine id, or 'new'
  const [opened, setOpened] = useState<Record<string, boolean>>({}); // which routines are open; they start closed
  const [areas, setAreas] = useState<string[]>([]); // body areas picked for a made-for-you routine
  const forAreas = areaRoutine(areas);
  const pickedId = body || (forAreas ? areaRouteId(areas) : null);
  const picked = body ? ROUTINES[body] : forAreas;
  const [calendar, setCalendar] = useState(false);
  const close = useCallback(() => setEdit(null), []);
  const streak = stretchStreak(S), done = S.stretch.includes(todayStr());
  const start = (id: string) => go(`/stretch/${id}`);
  // Typing a stretch finds it in our lists. If we don't have it, the person can ask us for it, like a missing exercise.
  const signedIn = auth.use().status === 'in';
  const [query, setQuery] = useState('');
  const [ref, setRef] = useState(NO_REFERENCE);
  const q = query.trim().toLowerCase();
  const hits = q ? [...new Set([...STRETCHES, ...MORE_STRETCHES, ...WAKERS, ...S.myStretches].filter(x => x.n.toLowerCase().includes(q)).map(x => x.id))] : [];
  const sendMissing = () => {
    if (ref.link.trim() && !youtubeLink(ref.link)) { toast('That isn’t a YouTube video link. Paste the link to one video, or clear the box.', { error: true }); return; }
    void sendMoveRequest(query.trim(), null, ref).then(r => {
      toast(r.ok ? 'Request sent. We’ll look at it.' : r.error, { error: !r.ok });
      if (r.ok) { setQuery(''); setRef(NO_REFERENCE); }
    });
  };
  const remove = (id: string) => { const prev = update(s => { s.myRoutines = s.myRoutines.filter(r => r.id !== id); }); toast('Routine deleted.', { undo: () => restore(prev) }); };
  return (
    <main className="screen stretch">
      <Header section title="Stretching" sub={done ? `Done for today${streak > 1 ? `. ${streak} days in a row.` : '.'}` : streak ? `${streak}-day streak. Keep it going.` : 'Loosen up, or follow the plan you were given.'} />
      <Btn block onClick={() => setCalendar(true)}><Icon n="chart" size={16} />Stretch calendar</Btn>
      {calendar && <HistorySheet open only="stretch" onClose={() => setCalendar(false)} />}
      <h2>Stretch a muscle</h2>
      <section className="card">
        <p className="muted small">Pick your whole body, half of it, or just what feels tight.</p>
        <div className="grid3" role="group" aria-label="Body to stretch">
          {(Object.keys(ROUTINES) as RoutineId[]).map(id => { const on = body === id; return <button key={id} type="button" className={`chip${on ? ' on' : ''}`} aria-pressed={on} onClick={() => { setBody(on ? null : id); setAreas([]); }}>{ROUTINES[id].n.replace(' stretch', '')}</button>; })}
        </div>
        <Field label="Find a stretch">{i => <input id={i} className="inp" maxLength={60} autoComplete="off" placeholder="e.g. hip flexor" value={query} onChange={e => setQuery(e.target.value)} />}</Field>
        {q && hits.length > 0 && <StretchList ids={hits} />}
        {q.length >= 3 && hits.length === 0 && <>
          <p className="note info">We don’t have “{query.trim()}” yet.</p>
          {signedIn ? <>
            <ReferenceBox value={ref} onChange={setRef} />
            <Btn kind="pri" block onClick={sendMissing}>Send request</Btn>
          </> : <p className="small muted">Sign in to request a video of it.</p>}
        </>}
        <div className="chips" role="group" aria-label="Areas to stretch">
          {AREAS.map(a => { const on = areas.includes(a.id); return <button key={a.id} type="button" className={`chip${on ? ' on' : ''}`} aria-pressed={on} onClick={() => { setAreas(on ? areas.filter(x => x !== a.id) : [...areas, a.id]); setBody(null); }}>{a.n}</button>; })}
        </div>
        {picked && pickedId && <>
          <Btn kind="pri" block onClick={() => start(pickedId)}><Icon n="play" size={16} />Start · about {minutesOf(pickedId)} min</Btn>
          <StretchList ids={picked.ids} />
        </>}
      </section>
      <div className="row between"><h2>My routines</h2>{S.myRoutines.length > 0 && <Btn small onClick={() => setEdit('new')}><Icon n="plus" size={16} />New routine</Btn>}</div>
      {!S.myRoutines.length && <section className="card">
        <p className="muted">Got stretches from a trainer or physical therapist? Add them here with your own times or reps.</p>
        <Btn kind="pri" block onClick={() => setEdit('new')}><Icon n="plus" size={16} />New routine</Btn>
      </section>}
      {S.myRoutines.map(r => {
        const count = steps(r.id, S.myRoutines, S.myStretches).length;
        return (
          <section key={r.id} className="card routine" aria-label={r.n}>
            <div className="row between">
              <button type="button" className="routine-head grow" aria-expanded={!!opened[r.id]} onClick={() => setOpened({ ...opened, [r.id]: !opened[r.id] })}>
                <span className="caret" aria-hidden="true"><Icon n="chev" size={16} /></span>
                <span className="grow"><h3>{r.n}</h3><span className="small muted">{count ? `${r.ids.length} ${r.ids.length === 1 ? 'stretch' : 'stretches'} · about ${minutesOf(r.id, S.myRoutines, S.myStretches)} min` : 'No stretches yet'}</span></span>
              </button>
              <IconBtn n="edit" label={`Edit ${r.n}`} onClick={() => setEdit(r.id)} /><IconBtn n="trash" label={`Delete ${r.n}`} onClick={() => remove(r.id)} /></div>
            <div hidden={!opened[r.id]}><StretchList ids={r.ids} /></div>
            <Btn kind="pri" block disabled={!count} onClick={() => start(r.id)}><Icon n="play" size={16} />Start {r.n}</Btn>
          </section>
        );
      })}
      {edit && <RoutineSheet id={edit === 'new' ? null : edit} newId={`r_${uid()}`} onClose={close} />}
    </main>
  );
}

/** What a stretch or routine move must be agreed to first. Routines can hold any move someone typed in. */
export const riskOf = (s: Stretch) => riskOfMove(s.n, stretchDemo(s.id, s.n, s.fig)?.id);

/** A routine with a flip or a heavy lift in it asks before it starts. */
export function StretchRun({ id }: { id: string }) {
  const S = useS(), kinds = all(...steps(id, S.myRoutines, S.myStretches).map(x => riskOf(x.s)));
  if (missing(kinds, agreed.use()).length) return <main className="screen"><Header title={routineOf(id, S.myRoutines)?.n || 'Stretch'} back={() => go('/stretch')} /><section className="card"><RiskGate kinds={kinds} onBack={() => go('/stretch')}>{null}</RiskGate></section></main>;
  return <Run id={id} />;
}

/** Guided routine: each step runs on a timer and moves on by itself. Steps counted in reps wait for a tap. */
function Run({ id }: { id: string }) {
  const S = useS();
  const list = steps(id, S.myRoutines, S.myStretches);
  const name = routineOf(id, S.myRoutines)?.n || 'Stretch';
  const [idx, setIdx] = useState(0); // list.length: finished
  const [end, setEnd] = useState(() => Date.now() + (list[0]?.sec || 0) * 1000);
  const [left, setLeft] = useState<number | null>(null); // ms left while paused
  const [gained, setGained] = useState(0);
  const [typed, setTyped] = useState<Record<number, string>>({}); // reps entered, by step
  const [repErr, setRepErr] = useState<string | null>(null);
  const running = idx < list.length;
  useAwake(running && list.length > 0);
  const step = list[idx];
  const repsAt = (i: number) => typed[i] ?? String(list[i]?.reps ?? '');
  const [weights, setWeights] = useState<Record<string, string>>({}); // weight typed, by stretch
  const [weightErr, setWeightErr] = useState<string | null>(null);
  const u = S.settings.units;
  const weightOf = (sid: string) => weights[sid] ?? (S.stretchKg[sid] ? String(wOut(S.stretchKg[sid], u)) : '');
  /** Remembers the weights typed here for next time and for the history. A blank or 0 clears it. */
  const saveWeights = () => {
    const changed = Object.entries(weights).flatMap(([sid, w]) => {
      const v = w.trim() ? num(w) : 0, kg = v ? wIn(v, u) : 0;
      return v != null && (!kg || !check('kg', kg, u)) ? [[sid, kg] as const] : [];
    });
    if (changed.length) update(s => { for (const [sid, kg] of changed) { if (kg) s.stretchKg[sid] = kg; else delete s.stretchKg[sid]; } });
  };
  /** The first `n` steps with the reps the person really did. A skipped set holds 0 and was not done. */
  const doneTo = (n: number, skipped = -1) => list.slice(0, n).flatMap((x, i) => {
    if (i === skipped) return [];
    if (!x.reps) return [x];
    const v = Math.round(num(repsAt(i)) ?? x.reps);
    return v > 0 ? [{ ...x, reps: v }] : [];
  });
  const timed = !!step && !step.reps;
  const now = useNow(running && timed && left == null);
  const msLeft = left ?? end - now;

  const goTo = (i: number, skipped = false) => {
    // Going on checks what was typed; going back never traps anyone.
    const bad = i > idx && !skipped && step?.reps ? check('reps', num(repsAt(idx))) : null;
    setRepErr(bad);
    const w = step ? weightOf(step.s.id).trim() : '', typedKg = w && w !== '0' ? num(w) : null;
    const badW = i > idx && !skipped && w && w !== '0' ? check('kg', typedKg == null ? null : wIn(typedKg, u), u) : null;
    setWeightErr(badW);
    if (bad || badW) return;
    // A set counted in reps ends when the person says so; a timed one rings by itself when the clock runs out.
    if (i > idx && !skipped && step?.reps && S.settings.sound) setDoneSound(S.settings.volume);
    saveWeights();
    if (i >= list.length) { setGained(markStretched(doneTo(list.length, skipped ? idx : -1))); confetti(110); setIdx(list.length); return; }
    setIdx(i); setEnd(Date.now() + list[i].sec * 1000); setLeft(null);
  };
  useEffect(() => {
    if (!running || !timed || left != null || msLeft > 0) return;
    if (S.settings.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(150);
    if (S.settings.sound) beep(S.settings.volume);
    goTo(idx + 1);
  }, [msLeft, running, left]);

  const exit = () => {
    // Most of the routine counts as a stretch day.
    saveWeights();
    if (idx >= list.length / 2) { markStretched(doneTo(idx)); toast('Stretch saved for today.'); }
    go('/stretch');
  };

  if (!list.length) return <main className="screen runner"><section className="card"><p>That routine has no stretches.</p><Btn block onClick={() => go('/stretch')}>Back to Stretch</Btn></section></main>;
  if (!running) return (
    <main className="screen runner">
      <section className="hero done">
        <span className="tag">Stretch done{gained > 0 ? ` · +${gained} XP` : ''}</span>
        <h2 className="display">Nice and loose</h2>
        <p>{stretchStreak(S) > 1 ? `${stretchStreak(S)} days in a row.` : 'Come back tomorrow to start a streak.'}</p>
        <Btn kind="pri" block onClick={() => go('/')}>Back to Home</Btn>
      </section>
    </main>
  );

  const next = list[idx + 1];
  const demo = stretchDemo(step.s.id, step.s.n, step.s.fig), kg = S.stretchKg[step.s.id];
  /** Moves on without counting this set. */
  const skipSet = () => { setTyped({ ...typed, [idx]: '0' }); goTo(idx + 1, true); };
  const togglePause = () => { if (left != null) { setEnd(Date.now() + left); setLeft(null); } else setLeft(Math.max(0, end - Date.now())); };
  return (
    <main className="screen runner">
      <div className="runner-top">
        <Btn small onClick={exit}><Icon n="x" size={16} />Exit</Btn>
        <div className="center"><b>{name}</b><span className="small muted num">{idx + 1} of {list.length}</span></div>
        <IconBtn n={S.settings.sound ? 'sound' : 'mute'} label={S.settings.sound ? 'Turn the timer sound off' : 'Turn the timer sound on'} onClick={() => update(s => { s.settings.sound = !s.settings.sound; })} />
      </div>
      <Bar value={idx} max={list.length} label="Stretches done" />
      <section className="card restcard stretchcard" aria-live="polite">
        <p className="setline">{[sideName(step) || (step.reps ? 'Reps' : 'Hold'), step.round].filter(Boolean).join(' · ')}</p>
        <h2 className="display">{step.s.n}</h2>
        {timed ? <>
          <p className="display timer num" role="timer" aria-live="off">{hms(Math.max(0, Math.ceil(msLeft / 1000)))}</p>
          <Bar value={step.sec - msLeft / 1000} max={step.sec} label="Time in this stretch" />
        </> : <p className="display timer num">{repsText(step.reps!)}</p>}
        {demo && <DemoPlayer key={demo.id} id={demo.id} label={step.s.n} />}
        {step.s.cue && <p>{step.s.cue}</p>}
        {!timed && <>
          <Stopwatch key={idx} />
          <Stepper label={step.side ? `Reps done, ${sideName(step)!.toLowerCase()}` : 'Reps done'} value={repsAt(idx)} onChange={v => { setTyped({ ...typed, [idx]: v }); setRepErr(null); }} step={1} min={1} error={repErr} />
        </>}
        {(!timed || !!kg || needsWeight(step.s.n)) && <Stepper key={step.s.id} label={needsWeight(step.s.n) ? `Weight (${u.w})` : `Weight (${u.w}), if any`} value={weightOf(step.s.id)}
          onChange={v => { setWeights({ ...weights, [step.s.id]: v }); setWeightErr(null); }} step={u.w === 'lb' ? 5 : 2.5} error={weightErr} />}
        <div className="grid3">
          <Btn onClick={() => goTo(Math.max(0, idx - 1))} disabled={idx === 0}>Back</Btn>
          {timed ? <Btn onClick={togglePause}>{left != null ? 'Resume' : 'Pause'}</Btn> : <Btn onClick={skipSet}>Skip</Btn>}
          <Btn kind="pri" onClick={() => goTo(idx + 1)}>{next ? 'Next' : 'Finish'}</Btn>
        </div>
      </section>
      <UpNext rows={list.slice(idx + 1).map(x => ({ name: x.s.n, sub: [sideName(x), x.round, x.reps ? repsText(x.reps) : `${x.sec} s`].filter(Boolean).join(' · ') }))} />
    </main>
  );
}
