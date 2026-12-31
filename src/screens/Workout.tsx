import { useEffect, useState } from 'react';
import { data, discardWorkout, elapsedSec, finishWorkout, held, patchActive, riskOfActive, update, useS, waiting, type Active, type Summary } from '../engine/store';
import { exOf } from '../engine/library';
import { doneSets, rxText } from '../engine/training';
import { check, num } from '../engine/validate';
import { hms, wIn, wOut } from '../engine/units';
import { DemoPlayer, HowToText, NoVideo, Thumb, hasDemo } from '../ui/Demo';
import { canHoldWeight, eachOf, sidesOf } from '../engine/sides';
import { beep, setDoneSound, useAwake } from '../ui/sound';
import { UpNext } from '../ui/UpNext';
import { Stopwatch } from '../ui/Stopwatch';
import { xpOf } from '../engine/xp';
import { confetti } from '../ui/confetti';
import { RiskGate } from '../ui/Waiver';
import { agreed, missing } from '../engine/waivers';
import { Bar, Btn, Empty, Header, Icon, IconBtn, Sheet, go, useNow } from '../ui/kit';
import type { State } from '../engine/types';

export function Stepper({ label, value, onChange, step, min = 0, error }: { label: string; value: string; onChange: (v: string) => void; step: number; min?: number; error: string | null }) {
  const bump = (d: number) => onChange(String(Math.max(min, Math.round(((num(value) || 0) + d) * 10) / 10)));
  return (
    <div className="stepper">
      <label htmlFor={label}>{label}</label>
      <div className="row">
        <IconBtn n="minus" label={`Less ${label.toLowerCase()}`} onClick={() => bump(-step)} />
        <input id={label} className="inp num" inputMode="decimal" value={value} onChange={e => onChange(e.target.value)} aria-invalid={!!error} aria-describedby={error ? label + 'e' : undefined} />
        <IconBtn n="plus" label={`More ${label.toLowerCase()}`} onClick={() => bump(step)} />
      </div>
      {error && <p className="err" id={label + 'e'} role="alert">{error}</p>}
    </div>
  );
}

/** Rest countdown with pause, plus and minus 15 seconds, skip and a sound switch. */
function Rest({ a, S, paused }: { a: Active; S: State; paused: boolean }) {
  const rest = a.rest!;
  const now = useNow(rest.left == null);
  const left = rest.left ?? rest.end - now;
  useEffect(() => {
    if (rest.left != null || left > 0) return;
    if (S.settings.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate?.([200, 100, 200]);
    if (S.settings.sound) beep(S.settings.volume);
    patchActive(x => { x.rest = null; });
  }, [left, rest.left, S.settings.sound, S.settings.vibrate]);
  const shift = (ms: number) => patchActive(x => { const r = x.rest!; if (r.left != null) r.left = Math.max(1000, r.left + ms); else r.end = Math.max(Date.now() + 1000, r.end + ms); r.total = Math.max(1, r.total + ms / 1000); });
  const toggle = () => patchActive(x => { const r = x.rest!; if (r.left != null) { r.end = Date.now() + r.left; r.left = null; } else r.left = Math.max(0, r.end - Date.now()); });
  const next = a.entries[a.idx], setNo = doneSets(next).length + 1;
  return (
    <section className="card restcard" aria-label="Rest timer">
      <div className="row between">
        <span className="eyebrow">Rest</span>
        <IconBtn n={S.settings.sound ? 'sound' : 'mute'} label={S.settings.sound ? 'Turn the timer sound off' : 'Turn the timer sound on'} onClick={() => update(s => { s.settings.sound = !s.settings.sound; })} />
      </div>
      <p className="display timer num" role="timer" aria-live="off">{hms(Math.max(0, Math.ceil(left / 1000)))}</p>
      <Bar value={Math.max(0, rest.total - left / 1000)} max={rest.total} label="Rest elapsed" />
      <div className="upnext"><Thumb id={next.exId} /><p className="muted small">Up next: {exOf(S, next.exId).n}, set {setNo} of {next.sets.length}</p></div>
      <div className="grid4">
        <Btn onClick={() => shift(-15000)} aria-label="15 seconds less">−15 s</Btn>
        <Btn onClick={toggle} disabled={paused}>{rest.left != null ? 'Resume' : 'Pause'}</Btn>
        <Btn onClick={() => shift(15000)} aria-label="15 seconds more">+15 s</Btn>
        <Btn kind="pri" onClick={() => patchActive(x => { x.rest = null; })}>Skip</Btn>
      </div>
    </section>
  );
}

function SetCard({ a, S, onFinish }: { a: Active; S: State; onFinish: () => void }) {
  const e = a.entries[a.idx], ex = exOf(S, e.exId), rx = S.rx[e.exId];
  const u = S.settings.units;
  const setNo = doneSets(e).length, last = doneSets(e).pop();
  const time = ex.t === 'time', optional = ex.t === 'reps' && canHoldWeight(e.exId);
  const loadKey = ex.t === 'assist' ? 'assistKg' : ex.t === 'weight' || ex.t === 'weighted' || optional ? 'kg' : null;
  const [val, setVal] = useState(''), [load, setLoad] = useState(''), [errs, setErrs] = useState<{ val: string | null; load: string | null }>({ val: null, load: null });
  useEffect(() => {
    setVal(String((time ? last?.sec : last?.reps) ?? rx?.hi ?? (time ? 20 : 5)));
    setLoad(optional ? (last?.kg ? String(wOut(+last.kg, u)) : '') : loadKey ? String(wOut(+(last?.[loadKey] ?? rx?.[loadKey] ?? (loadKey === 'assistKg' ? 20 : 0)), u)) : '');
    setErrs({ val: null, load: null });
    // Runs only when the exercise or set changes, so typing is never overwritten.
  }, [a.idx, setNo]);
  const kgOf = (v: string) => { const n = num(v); return n == null ? null : wIn(n, u); };
  const done = () => {
    const bad = { val: check(time ? 'sec' : 'reps', num(val)), load: loadKey && !(optional && !load.trim()) ? check('kg', kgOf(load), u) : null };
    setErrs(bad);
    if (bad.val || bad.load) return;
    if (S.settings.sound) setDoneSound(S.settings.volume);
    let finished = false;
    patchActive(x => {
      const cur = x.entries[x.idx], s = cur.sets[setNo];
      s.done = true; s[time ? 'sec' : 'reps'] = num(val)!;
      if (loadKey && !(optional && !kgOf(load))) s[loadKey] = kgOf(load)!;
      const restSec = x.rests[x.idx];
      if (doneSets(cur).length >= cur.sets.length) {
        const nextIdx = x.entries.findIndex((en, i) => i > x.idx && doneSets(en).length < en.sets.length);
        const wrap = nextIdx < 0 ? x.entries.findIndex(en => doneSets(en).length < en.sets.length) : nextIdx;
        if (wrap < 0) { finished = true; return; }
        x.idx = wrap;
      }
      if (restSec > 0) x.rest = { end: Date.now() + restSec * 1000, total: restSec, left: null };
    });
    if (finished) onFinish();
  };
  const skip = () => {
    let finished = false;
    patchActive(x => {
      x.entries[x.idx].sets = doneSets(x.entries[x.idx]);
      const nextIdx = x.entries.findIndex(en => doneSets(en).length < en.sets.length);
      if (nextIdx < 0) finished = true; else x.idx = nextIdx;
    });
    if (finished) onFinish();
  };
  return (
    <section className="card setcard">
      <p className="eyebrow">Set {setNo + 1} of {e.sets.length}{e.booster ? ' · extra practice' : ''}</p>
      <h1 className="display">{ex.n}</h1>
      <p className="target">{rxText(S, e.exId, rx)}{eachOf(e.exId)}</p>
      {sidesOf(e.exId) && <p className="setline">{sidesOf(e.exId)}</p>}
      {hasDemo(e.exId) ? <DemoPlayer id={e.exId} /> : <NoVideo />}
      {/* The clock fills in the seconds as it runs, so a hold never has to be counted in the head. */}
      {time && <Stopwatch key={`${a.idx}-${setNo}`} onTime={sec => { setVal(String(sec)); setErrs({ val: null, load: null }); }} />}
      <div className={loadKey ? 'grid2' : ''}>
        <Stepper label={time ? 'Seconds held' : 'Reps done'} value={val} onChange={setVal} step={time ? 5 : 1} min={1} error={errs.val} />
        {loadKey && <Stepper label={loadKey === 'assistKg' ? `Help (${u.w})` : optional ? `Weight (${u.w}), if any` : `Added weight (${u.w})`} value={load} onChange={setLoad} step={u.w === 'lb' ? 5 : 2.5} error={errs.load} />}
      </div>
      <Btn kind="pri" block className="big" onClick={done}>Done set</Btn>
      <HowToText id={e.exId} />
      <button type="button" className="link" onClick={skip}>Skip this exercise</button>
    </section>
  );
}

function Done({ sum }: { sum: Summary & { xp: number } }) {
  useEffect(() => { if (!sum.partial) confetti(sum.pbs.length ? 240 : 140); }, [sum]);
  return (
    <main className="screen runner">
      <p className="eyebrow">{sum.partial ? 'Progress saved' : 'Workout complete'}</p>
      <h1 className="display">{sum.partial ? 'Saved for today' : 'Nice work'}</h1>
      <dl className="tiles">
        {sum.xp > 0 && <div className="card"><dt>XP earned</dt><dd className="display num">+{sum.xp}</dd></div>}
        <div className="card"><dt>Duration</dt><dd className="display num">{hms(sum.durSec)}</dd></div>
        <div className="card"><dt>Sets</dt><dd className="display num">{sum.sets}</dd></div>
        {sum.reps > 0 && <div className="card"><dt>Reps</dt><dd className="display num">{sum.reps}</dd></div>}
        {sum.holdSec > 0 && <div className="card"><dt>Time held</dt><dd className="display num">{hms(sum.holdSec)}</dd></div>}
      </dl>
      {sum.pbs.map((p, i) => <p key={i} className="card badge"><span className="rainbow">Personal best</span><b>{p.name}</b><span className="num">{p.text}</span></p>)}
      {sum.notes.map((n, i) => <p key={i} className="note info">{n}</p>)}
      <Btn kind="pri" block onClick={() => go('/')}>Back to Home</Btn>
    </main>
  );
}

/** Keeps the workout in progress when another one was asked for. */
const stay = () => waiting.set(null);

/** The session screen: one exercise at a time, a rest timer between sets, and a summary at the end. */
export default function Workout() {
  const S = useS();
  const { active: a } = data.use();
  const [sum, setSum] = useState<(Summary & { xp: number }) | null>(null);
  const [leaving, setLeaving] = useState(false);
  const other = waiting.use(), hold = held.use(), said = agreed.use();
  // Leaving the page drops a workout that still waits for an answer.
  useEffect(() => () => { if (!location.hash.startsWith('#/workout')) held.set(null); }, []);
  // Agreeing starts the workout that was waiting for it.
  const ready = !!hold && !missing(hold.kinds, said).length;
  useEffect(() => { if (ready) held.get()?.start(); }, [ready]);
  const kinds = hold?.kinds || (a ? riskOfActive(S, a) : []), blocked = !other && missing(kinds, said).length > 0;
  const paused = !!a?.pausedAt;
  useAwake(!!a && !paused && !sum && !blocked);
  const now = useNow(!!a && !paused, 1000);
  if (sum) return <Done sum={sum} />;
  if (hold || blocked) return (
    <main className="screen">
      <Header title="Workout" back={() => go('/')} />
      <section className="card">
        {!hold && <p className="small muted">Your workout in progress is kept.</p>}
        <RiskGate kinds={kinds} onBack={() => go('/')}><p className="muted" role="status">One moment…</p></RiskGate>
      </section>
    </main>
  );
  if (!a) return <main className="screen runner"><Empty text="No workout is in progress." action="Back to Home" onAction={() => go('/')} /></main>;

  const total = a.entries.reduce((n, e) => n + e.sets.length, 0), done = a.entries.reduce((n, e) => n + doneSets(e).length, 0);
  const finish = (partial: boolean) => { const before = xpOf(data.get().S); const s = finishWorkout(partial); if (s) setSum({ ...s, xp: xpOf(data.get().S) - before }); else go('/'); };
  const pause = () => patchActive(x => {
    if (x.pausedAt) { x.pausedMs += Date.now() - x.pausedAt; x.pausedAt = null; if (x.rest?.left != null) { x.rest.end = Date.now() + x.rest.left; x.rest.left = null; } }
    else { x.pausedAt = Date.now(); if (x.rest && x.rest.left == null) x.rest.left = Math.max(0, x.rest.end - Date.now()); }
  });
  const exit = () => { if (done) setLeaving(true); else { discardWorkout(); go('/'); } };
  // The other exercises with sets left, in the order the session will reach them.
  const later = [...a.entries.slice(a.idx + 1), ...a.entries.slice(0, a.idx)].flatMap(e => {
    const left = e.sets.length - doneSets(e).length;
    return left ? [{ name: exOf(S, e.exId).n, sub: `${left} ${left === 1 ? 'set' : 'sets'} · ${rxText(S, e.exId, S.rx[e.exId])}${eachOf(e.exId)}` }] : [];
  });
  return (
    <main className="screen runner">
      <div className="runner-top">
        <Btn small onClick={exit}><Icon n="x" size={16} />Exit</Btn>
        <div className="center"><b>{a.title}</b><span className="small muted num" aria-label="Time elapsed">{hms(elapsedSec(a, now))}</span></div>
        <Btn small onClick={pause} aria-pressed={paused}><Icon n={paused ? 'play' : 'pause'} size={16} />{paused ? 'Resume' : 'Pause'}</Btn>
      </div>
      <Bar value={done} max={total} label={`Sets done: ${done} of ${total}`} />
      {!paused && later[0] && <p className="nextline small" aria-label="The exercise after this one"><span className="eyebrow">After this</span><b>{later[0].name}</b><span className="muted">{later[0].sub}</span></p>}
      {paused
        ? <section className="card pausecard"><h1 className="display">Paused</h1><p className="muted">The clock and the rest timer are stopped.</p><Btn kind="pri" block className="big" onClick={pause}>Resume workout</Btn></section>
        : a.rest ? <Rest a={a} S={S} paused={paused} /> : <SetCard a={a} S={S} onFinish={() => finish(false)} />}
      {/* The very next exercise is on the line under the progress bar, so this list starts with the one after it. */}
      {!paused && <UpNext rows={later} after={1} />}
      <Sheet open={leaving} onClose={() => setLeaving(false)} title="Leave this workout?">
        <p className="muted">You have done {done} of {total} {total === 1 ? 'set' : 'sets'}.</p>
        <div className="actions col">
          <Btn kind="pri" block onClick={() => { setLeaving(false); finish(true); }}>Save progress and exit</Btn>
          <Btn kind="danger" block onClick={() => { discardWorkout(); go('/'); }}>Exit without saving</Btn>
          <Btn kind="ghost" block onClick={() => setLeaving(false)}>Keep going</Btn>
        </div>
      </Sheet>
      <Sheet open={!!other} onClose={stay} title="You have a workout in progress">
        <p className="muted">“{a.title}” has {done} of {total} {total === 1 ? 'set' : 'sets'} done. What should happen to it before “{other?.title}” starts?</p>
        <div className="actions col">
          <Btn kind="pri" block onClick={stay}>Carry on with it</Btn>
          <Btn block onClick={() => { finishWorkout(true); other?.start(); }}>Save it and start the new one</Btn>
          <Btn kind="danger" block onClick={() => other?.start()}>Throw it away and start the new one</Btn>
        </div>
      </Sheet>
    </main>
  );
}
