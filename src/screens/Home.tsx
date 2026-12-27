import { useCallback, useState } from 'react';
import { HistorySheet } from '../ui/History';
import { LevelsSheet } from '../ui/Levels';
import { data, restore, startWorkout, update, useS, prefs, setPrefs } from '../engine/store';
import { deleteCardio, deleteLog } from '../engine/edit';
import { deleteWeightLog } from '../engine/weights';
import { addDays, dowOf, fmt, todayStr } from '../engine/dates';
import { dayInfo, logSets, planFor, rxText, weekInfo, type DayInfo } from '../engine/training';
import { eachOf } from '../engine/sides';
import { cardioLine, cardioName, weeklyStreak } from '../engine/stats';
import { levelOf, xpOf } from '../engine/xp';
import { hms } from '../engine/units';
import { LEGAL_VERSION, auth } from '../cloud/auth';
import { toast } from '../ui/toast';
import { Bar, Btn, Empty, Header, Icon, IconBtn, Sheet, go } from '../ui/kit';
import { ExRow, HowToSheet } from '../ui/Demo';
import { openCardioLog } from './Cardio';
import type { Session, State } from '../engine/types';
import { createAccount } from './Auth';
import { MyWorkouts } from './Build';

const STATUS_TEXT = { done: 'done', partial: 'partly done', missed: 'missed', rest: 'rest day', planned: 'planned' } as const;
const STATUS_ICON = { done: 'check', partial: 'minus', missed: 'x', rest: '', planned: '' } as const;
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const minutes = (s: Session, S: State) => Math.max(5, Math.round(s.items.reduce((t, it) => t + (it.sets || S.rx[it.exId]?.sets || 2) * (40 + (it.rest ?? 60)), 0) / 300) * 5);

function nextPlanned(S: State, from: string): string | null {
  for (let i = 1; i <= 14; i++) {
    const d = addDays(from, i), cal = planFor(S, d);
    if (cal) return `Next: ${S.sessions[cal].n}, ${fmt(d, { weekday: 'long' })}`;
    if (S.cardioDays.includes(dowOf(d))) return `Next: cardio, ${fmt(d, { weekday: 'long' })}`;
  }
  return null;
}

/** Everything about one day: what was planned, what was logged, and what can be started. */
function DaySheet({ date, onClose }: { date: string | null; onClose: () => void }) {
  const S = useS();
  if (!date) return null;
  const today = todayStr(), d = dayInfo(S, date, today), past = date <= today;
  // A plan built from one skill gives every training day the same session. Those are offered once, not once per day.
  const same = new Set<string>();
  const sessions = Object.keys(S.sessions).sort((a, b) => +(b === d.cal) - +(a === d.cal)).filter(k => {
    const sig = `${S.sessions[k].n}|${S.sessions[k].items.map(i => i.exId).join(',')}`;
    return same.has(sig) ? false : !!same.add(sig);
  });
  const undoable = (msg: string, fn: (s: State) => void) => { const prev = update(fn); toast(msg, { undo: () => restore(prev) }); };
  return (
    <Sheet open onClose={onClose} title={fmt(date, { weekday: 'long', month: 'short', day: 'numeric' })}>
      {d.logs.map(l => (
        <div key={l.id} className="row line">
          <div className="grow"><b>{l.title || S.sessions[l.kind || '']?.n || 'Workout'}</b><div className="small muted">{logSets(l)} sets{l.durSec ? ` · ${hms(l.durSec)}` : ''}{l.partial ? ' · ended early' : ''}</div></div>
          <IconBtn n="trash" label="Delete this workout" onClick={() => undoable('Workout deleted.', s => deleteLog(s, l.id))} />
        </div>
      ))}
      {d.runs.map(r => (
        <div key={r.id} className="row line">
          <div className="grow"><b>{cardioName(r)}</b><div className="small muted">{cardioLine(S, r)}</div></div>
          <IconBtn n="trash" label="Delete this cardio session" onClick={() => undoable('Cardio session deleted.', s => deleteCardio(s, r.id))} />
        </div>
      ))}
      {d.gym.map(l => (
        <div key={l.id} className="row line">
          <div className="grow"><b>{l.title}</b><div className="small muted">{plural(l.entries.length, 'lift')} · {plural(l.entries.reduce((n, e) => n + e.sets.length, 0), 'set')}{l.durSec ? ` · ${hms(l.durSec)}` : ''}</div></div>
          <IconBtn n="trash" label="Delete this gym session" onClick={() => undoable('Gym session deleted.', s => deleteWeightLog(s, l.id))} />
        </div>
      ))}
      {!d.logs.length && !d.runs.length && !d.gym.length && <p className="muted">{d.planned ? `${[d.cal && S.sessions[d.cal].n, d.cardioPlanned && 'Cardio'].filter(Boolean).join(' and ')} ${past ? 'was planned. Nothing is logged yet.' : 'is planned.'}` : 'Rest day. Nothing planned and nothing logged.'}</p>}
      {past && <div className="actions col">
        {sessions.map(k => <Btn key={k} kind={k === d.cal ? 'pri' : 'plain'} block onClick={() => { startWorkout(k, date); go('/workout'); }}>Start {S.sessions[k].n}</Btn>)}
        <Btn block onClick={() => openCardioLog(date)}>Log cardio</Btn>
      </div>}
    </Sheet>
  );
}

function Hero({ day, openDay }: { day: DayInfo; openDay: () => void }) {
  const S = useS();
  const { active } = data.use();
  const guest = !auth.use().id;
  const next = nextPlanned(S, day.date);
  if (active) return (
    <section className="hero">
      <span className="tag">In progress</span>
      <h2 className="display">{active.title}</h2>
      <Btn kind="pri" block onClick={() => go('/workout')}>Resume workout</Btn>
    </section>
  );
  const strengthDone = day.logs.some(l => !l.partial);
  if (day.cal && !strengthDone) {
    const ses = S.sessions[day.cal];
    return (
      <section className="hero">
        <span className="tag">{day.logs.length ? 'Partly done' : 'Today'}{ses.mine ? ' · my workout' : guest && !ses.plan ? ' · sample plan' : ''}</span>
        <h2 className="display">{ses.n}</h2>
        <p>{ses.items.length} exercises · about {minutes(ses, S)} min</p>
        <Btn kind="pri" block onClick={() => { startWorkout(day.cal!); go('/workout'); }}>Start workout</Btn>
      </section>
    );
  }
  if (day.cardioPlanned && !day.runs.length) return (
    <section className="hero cardio">
      <span className="tag">Today</span>
      <h2 className="display">Cardio day</h2>
      <p>Start a live session, or log it when you are back.</p>
      <Btn kind="pri" block onClick={() => go('/cardio')}>Go to cardio</Btn>
    </section>
  );
  if (!Object.keys(S.sessions).length && !S.cardioDays.length) return (
    <section className="card"><Empty text="No plan yet. Pick a skill path and your training days, and your sessions appear here. Or start a gym session, cardio or a stretch below." action="Choose a skill" onAction={() => go('/skills')} /></section>
  );
  const done = day.completed > 0 || day.logs.length > 0 || day.gym.length > 0;
  return (
    <section className={`hero ${done ? 'done' : 'off'}`}>
      <span className="tag">Today</span>
      <h2 className="display">{done ? 'Done for today' : 'Rest day'}</h2>
      {next && <p>{next}</p>}
      <Btn block onClick={openDay}>Train anyway</Btn>
    </section>
  );
}

/** Today's exercises with a picture of each. Tapping one shows how to do it. */
function TodayList({ day }: { day: DayInfo }) {
  const S = useS();
  const { active } = data.use();
  const [how, setHow] = useState<string | null>(null);
  if (active || !day.cal || day.logs.some(l => !l.partial)) return null;
  const items = S.sessions[day.cal].items;
  return (
    <section aria-label="Today’s exercises">
      <ul className="list">
        {items.map((it, i) => { const rx = S.rx[it.exId]; return <ExRow key={i} id={it.exId} sub={`${plural(it.sets || rx?.sets || 2, 'set')} · ${rxText(S, it.exId, rx)}${eachOf(it.exId)}`} onOpen={() => setHow(it.exId)} />; })}
      </ul>
      <HowToSheet id={how} onClose={() => setHow(null)} />
    </section>
  );
}

/** Streak, total and level: the reasons to come back tomorrow. The week streak opens the history, the level opens the XP rules. */
function Scoreboard() {
  const S = useS();
  const streak = weeklyStreak(S);
  const workouts = S.logs.filter(l => logSets(l) > 0).length + (S.weights || []).length + S.running.runs.length;
  const lv = levelOf(xpOf(S));
  const [sheet, setSheet] = useState<'history' | 'levels' | null>(null);
  const close = useCallback(() => setSheet(null), []);
  return (
    <>
      <div className="scores">
        <button type="button" className="score fire" aria-label={`${streak} week streak. See your history`} onClick={() => setSheet('history')}><i aria-hidden="true">🔥</i><b className="num">{streak}</b><span>Week streak ›</span></button>
        <div className="score done"><i aria-hidden="true">💪</i><b className="num">{workouts}</b><span>Workouts</span></div>
        <button type="button" className="score level" aria-label={`Level ${lv.level}, ${lv.toNext} XP to go. See the levels`} onClick={() => setSheet('levels')}><i aria-hidden="true">⭐</i><b className="num">{lv.level}</b><span>Level · {lv.toNext} XP to go ›</span><Bar value={lv.into} max={lv.span} label={`Progress to level ${lv.level + 1}`} /></button>
      </div>
      {sheet === 'history' && <HistorySheet open onClose={close} />}
      <LevelsSheet open={sheet === 'levels'} onClose={close} />
    </>
  );
}

/** Told once to people who were guests before devices were counted. Nothing is sent until they close it. */
function GuestNotice() {
  const { id } = auth.use();
  const { told } = prefs.use();
  if (id || told) return null;
  return (
    <section className="card">
      <h2>New: guest devices are counted</h2>
      <p className="small muted">The app now sends a random ID so we can count how many devices use it. Nothing you log is sent. You can turn this off in Profile. <a href="#/privacy">Privacy policy</a></p>
      <Btn small onClick={() => setPrefs({ told: true })}>OK</Btn>
    </section>
  );
}

/** Shown to accounts until they close it, whenever the terms or the privacy policy changed since they last saw them. */
function LegalNotice() {
  const S = useS();
  if (!auth.use().id || S.legal === LEGAL_VERSION) return null;
  return (
    <section className="card">
      <h2>We updated our terms and privacy policy</h2>
      <p className="small muted">Please read the <a href="#/terms">terms</a>, the <a href="#/privacy">privacy policy</a> and the <a href="#/health-data">health data policy</a>. If you don’t agree, you can delete your account in Profile.</p>
      <Btn small onClick={() => update(s => { s.legal = LEGAL_VERSION; })}>OK</Btn>
    </section>
  );
}

/** Guests can try everything, and are reminded that none of it is kept. */
function GuestSave() {
  if (auth.use().id) return null;
  return (
    <section className="card">
      <h2>Your progress isn’t being saved</h2>
      <p className="small muted">You’re touring as a guest. Data only saves once you create an account.</p>
      <Btn small kind="pri" onClick={createAccount}>Create account</Btn>
    </section>
  );
}

/** Home answers one question: what do I do right now? */
export default function Home() {
  const S = useS();
  const today = todayStr();
  const week = weekInfo(S, today);
  const [open, setOpen] = useState<string | null>(null);
  const name = S.profile.name.split(' ')[0];
  return (
    <main className="screen">
      <Header title={name ? `Hi, ${name}` : 'Welcome'} sub={fmt(today, { weekday: 'long', month: 'long', day: 'numeric' })} />
      <GuestSave />
      <GuestNotice />
      <LegalNotice />
      <Scoreboard />
      <Hero day={week.days.find(d => d.date === today)!} openDay={() => setOpen(today)} />
      <TodayList day={week.days.find(d => d.date === today)!} />
      <nav className="grid3 trainrow" aria-label="Train now">
        <Btn onClick={() => go('/weights')}><Icon n="weight" size={16} />Weights</Btn>
        <Btn onClick={() => go('/cardio')}><Icon n="cardio" size={16} />Cardio</Btn>
        <Btn onClick={() => go('/stretch')}><Icon n="stretch" size={16} />Stretch</Btn>
      </nav>
      <nav className="week" aria-label="This week">
        {week.days.map(d => (
          <button key={d.date} type="button" className={`${d.status}${d.date === today ? ' today' : ''}`} onClick={() => setOpen(d.date)}
            aria-label={`${fmt(d.date, { weekday: 'long' })} ${+d.date.slice(8)}: ${STATUS_TEXT[d.status]}`}>
            <span className="small">{fmt(d.date, { weekday: 'short' })}</span>
            <i>{STATUS_ICON[d.status] ? <Icon n={STATUS_ICON[d.status]} size={16} /> : null}</i>
          </button>
        ))}
      </nav>
      {week.planned > 0 && <section className="card">
        <div className="row between"><span>This week</span><b className="num">{week.completed > week.planned ? `${week.completed} sessions · ${week.planned} planned` : `${week.completed} of ${week.planned} ${week.planned === 1 ? 'session' : 'sessions'}`}</b></div>
        <Bar value={week.completed} max={week.planned} label="Sessions completed this week" />
      </section>}
      <MyWorkouts />
      <DaySheet date={open} onClose={() => setOpen(null)} />
    </main>
  );
}
