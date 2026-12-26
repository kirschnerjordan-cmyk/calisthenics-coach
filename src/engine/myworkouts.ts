import { CATS, EX, SKILLS, exOf, type Cat } from './library';
import { uid } from './dates';
import type { State } from './types';

// Workouts people build themselves. They are saved next to the planned sessions (`mine: true`) and are never
// touched when the plan is rebuilt. A weekday given to one of them (`myDays`) shows it in place of the planned session.

export const MAX_ITEMS = 20, MAX_WORKOUTS = 30;
/** One exercise in the builder: how many sets, and the reps or seconds to aim for in each. */
export interface Pick { exId: string; sets: number; target: number }

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(v) || lo));
const isTime = (S: State, id: string) => exOf(S, id).t === 'time';

/** The person's own workouts, in the order they were made. */
export const myWorkouts = (S: State): string[] => Object.keys(S.sessions).filter(k => S.sessions[k].mine);
/** The weekdays (0 = Sunday) a workout is set for. */
export const daysOf = (S: State, key: string): number[] => Object.keys(S.myDays || {}).filter(d => S.myDays[d] === key).map(Number).sort((a, b) => a - b);

/** Where the builder starts for an exercise: the person's current target when they have one. */
export function startPick(S: State, exId: string): Pick {
  const ex = exOf(S, exId), rx = S.rx[exId], time = ex.t === 'time';
  return { exId, sets: clamp(rx?.sets || 3, 1, 10), target: rx?.hi || (ex.adv ? Math.min(ex.adv.val, time ? 30 : 10) : time ? 20 : 8) };
}
/** The exercises of a saved workout, as the builder shows them. */
export const picksOf = (S: State, key: string): Pick[] => (S.sessions[key]?.items || []).map(it => ({ ...startPick(S, it.exId), ...(it.sets ? { sets: clamp(it.sets, 1, 10) } : {}) }));

/** Saves a new workout or changes one. Returns its key. */
export function saveWorkout(S: State, key: string | null, name: string, picks: Pick[], days: number[]): string {
  const k = key && S.sessions[key]?.mine ? key : `M${uid()}`;
  const list = picks.filter((p, i) => picks.findIndex(q => q.exId === p.exId) === i).slice(0, MAX_ITEMS);
  for (const p of list) {
    const time = isTime(S, p.exId), hi = clamp(p.target, 1, time ? 600 : 200), rx = S.rx[p.exId];
    if (!rx) S.rx[p.exId] = { sets: clamp(p.sets, 1, 10), lo: hi, hi, opt: 0 };
    else if (rx.hi !== hi) S.rx[p.exId] = { ...rx, lo: Math.max(1, hi - Math.max(0, rx.hi - rx.lo)), hi }; // a changed target keeps the width of its range
  }
  S.sessions[k] = { n: name.trim().slice(0, 40) || 'My workout', items: list.map(p => ({ exId: p.exId, sets: clamp(p.sets, 1, 10), rest: isTime(S, p.exId) ? 45 : 60 })), mine: true };
  const mine = { ...(S.myDays || {}) };
  for (const d of Object.keys(mine)) if (mine[d] === k) delete mine[d];
  for (const d of days) if (Number.isInteger(d) && d >= 0 && d <= 6) mine[String(d)] = k;
  S.myDays = mine;
  return k;
}
export function deleteWorkout(S: State, key: string) {
  if (!S.sessions[key]?.mine) return;
  delete S.sessions[key];
  for (const d of Object.keys(S.myDays || {})) if (S.myDays[d] === key) delete S.myDays[d];
}
/** Adds one exercise to a saved workout. False when it is already there or the workout is full. */
export function addToWorkout(S: State, key: string, exId: string): boolean {
  const ses = S.sessions[key];
  if (!ses?.mine || ses.items.length >= MAX_ITEMS || ses.items.some(i => i.exId === exId)) return false;
  const p = startPick(S, exId);
  if (!S.rx[exId]) S.rx[exId] = { sets: p.sets, lo: p.target, hi: p.target, opt: 0 };
  ses.items.push({ exId, sets: p.sets, rest: isTime(S, exId) ? 45 : 60 });
  return true;
}

// ---------- the exercise picker ----------
/** Every word of a name, small words included: "Strict Pull-ups" -> strict, pull, up. */
const toks = (name: string) => name.toLowerCase().replace(/(pull|push|muscle|chin|sit|roll)[\s-]?(ups?|outs?)\b/g, '$1 $2').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean).map(w => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w === 'ups' ? 'up' : w));
let byCat: Record<Cat, string[]> | null = null;
/** Every exercise on a built-in skill path, filed under each section it appears in, easiest skills first. */
export function exercisesByCat(): Record<Cat, string[]> {
  if (byCat) return byCat;
  const out = Object.fromEntries(CATS.map(c => [c.id, [] as string[]])) as Record<Cat, string[]>;
  // An exercise is filed under the section whose skills use it most, and listed by how early it comes on the easiest of them.
  const seen: Record<string, Partial<Record<Cat, { n: number; at: number }>>> = {};
  for (const s of Object.values(SKILLS)) s.levels.forEach((l, i) => {
    const e = l.ex?.[0];
    if (!e || !s.cat || s.cat === 'flex' || !Object.hasOwn(EX, e)) return; // the retired Flexibility skills have no section
    const c = ((seen[e] ||= {})[s.cat] ||= { n: 0, at: 1e9 });
    c.n++; c.at = Math.min(c.at, (s.diff ?? 5) * 100 + i);
  });
  const at: Record<string, number> = {};
  for (const e of Object.keys(seen)) {
    const [cat, best] = (Object.entries(seen[e]) as [Cat, { n: number; at: number }][]).sort((a, b) => b[1].n - a[1].n || a[1].at - b[1].at)[0];
    out[cat].push(e); at[e] = best.at;
  }
  for (const c of CATS) out[c.id].sort((a, b) => at[a] - at[b]);
  return (byCat = out);
}
/** Exercises whose name has every typed word, shortest names first. */
export function findExercises(typed: string): string[] {
  const q = toks(typed);
  if (!q.length) return [];
  const all = [...new Set(Object.values(exercisesByCat()).flat())];
  return all.filter(id => { const w = toks(EX[id].n); return q.every(x => w.some(y => y.startsWith(x))); }).sort((a, b) => EX[a].n.length - EX[b].n.length);
}
/** The section an exercise is filed under. */
export const catOfExercise = (id: string): Cat | null => CATS.find(c => exercisesByCat()[c.id].includes(id))?.id || null;
