// Weight training: gym sessions logged as sets of reps and kilograms. Stored in kg, shown in the person's unit.
import { isDate } from './dates';
import type { LiftPlan, State, WeightEntry, WeightLog, WeightSet } from './types';

/** Ready-made sessions to start from. */
export const SPLITS: { name: string; lifts: string[] }[] = [
  { name: 'Chest & Back', lifts: ['Barbell bench press', 'Incline dumbbell press', 'Cable crossover', 'Lat pulldown', 'Seated cable row', 'Dumbbell bent-over row'] },
  { name: 'Shoulders & Arms', lifts: ['Overhead press', 'Lateral raise', 'Rear delt fly', 'Barbell curl', 'Hammer curl', 'Triceps pushdown'] },
  { name: 'Push', lifts: ['Barbell bench press', 'Overhead press', 'Incline dumbbell press', 'Lateral raise', 'Triceps pushdown', 'Skull crusher'] },
  { name: 'Pull', lifts: ['Lat pulldown', 'Seated cable row', 'Face pull', 'Barbell curl', 'Hammer curl', 'Rear delt fly'] },
  { name: 'Legs', lifts: ['Barbell back squat', 'Leg press', 'Barbell Romanian deadlift', 'Leg extension', 'Seated leg curl', 'Calf raise'] },
];

const MAX_LOGS = 600, MAX_SETS = 20, MAX_ENTRIES = 20;

const num = (v: unknown, max: number): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max ? v : null);
const text = (v: unknown, n: number): string => (typeof v === 'string' ? v.trim().slice(0, n) : '');

/** Keeps only well-formed logs, so a damaged save can't break the screen. */
export function cleanWeights(raw: unknown): WeightLog[] {
  if (!Array.isArray(raw)) return [];
  const out: WeightLog[] = [];
  for (const l of raw.slice(-MAX_LOGS)) {
    if (!l || typeof l !== 'object' || typeof l.id !== 'string' || !isDate(l.date) || !Array.isArray(l.entries)) continue;
    const entries: WeightEntry[] = [];
    for (const e of l.entries.slice(0, MAX_ENTRIES)) {
      if (!e || typeof e !== 'object' || typeof e.id !== 'string') continue;
      const sets: WeightSet[] = (Array.isArray(e.sets) ? e.sets : []).slice(0, MAX_SETS)
        .map((s: any) => ({ reps: num(s?.reps, 500), kg: num(s?.kg, 1000) }))
        .filter((s: WeightSet) => s.reps != null || s.kg != null);
      const name = text(e.name, 60);
      if (!name || !sets.length) continue;
      entries.push({ id: e.id.slice(0, 40), name, sets, note: text(e.note, 200) || undefined });
    }
    if (!entries.length) continue;
    out.push({ id: l.id.slice(0, 40), date: l.date, title: text(l.title, 40) || 'Gym session', entries, durSec: num(l.durSec, 86400) ?? undefined });
  }
  return out;
}

/** Adds a log, or replaces the one with the same id (editing). */
export function saveWeightLog(s: State, log: WeightLog) {
  const list = (s.weights || []).filter(l => l.id !== log.id);
  list.push(log);
  s.weights = list.slice(-MAX_LOGS);
}

export function deleteWeightLog(s: State, id: string) {
  s.weights = (s.weights || []).filter(l => l.id !== id);
}

/** Total lifted for a session: reps times kg, over every set that has both. */
export const volumeOf = (l: WeightLog) => l.entries.reduce((t, e) => t + e.sets.reduce((u, s) => u + (s.reps && s.kg ? s.reps * s.kg : 0), 0), 0);
export const setCount = (l: WeightLog) => l.entries.reduce((t, e) => t + e.sets.length, 0);

/** Heaviest load used on a lift in one session, or null if no weight was logged. */
export function topKg(l: WeightLog, name: string): number | null {
  let best: number | null = null;
  for (const e of l.entries) if (e.name.toLowerCase() === name.toLowerCase()) for (const s of e.sets) if (s.kg != null && (best == null || s.kg > best)) best = s.kg;
  return best;
}

/** Every lift the person has logged, most used first. */
export function liftsLogged(logs: WeightLog[]): string[] {
  const count = new Map<string, number>();
  for (const l of logs) for (const e of l.entries) { const k = e.name; count.set(k, (count.get(k) || 0) + 1); }
  return [...count.keys()].sort((a, b) => (count.get(b)! - count.get(a)!) || a.localeCompare(b));
}

/** The heaviest load per session for one lift, oldest first. */
export function liftHistory(logs: WeightLog[], name: string): { date: string; kg: number }[] {
  return logs.filter(l => l.date && topKg(l, name) != null)
    .map(l => ({ date: l.date, kg: topKg(l, name)! }))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** What was done the last time this lift was logged, newest session first. `skip` leaves out the session being edited. */
export function lastSets(logs: WeightLog[], name: string, skip?: string): { date: string; sets: WeightSet[] } | null {
  const k = name.toLowerCase();
  let best: { date: string; sets: WeightSet[] } | null = null;
  for (const l of logs) {
    if (l.id === skip) continue;
    const e = l.entries.find(x => x.name.toLowerCase() === k);
    if (e && (!best || l.date >= best.date)) best = { date: l.date, sets: e.sets };
  }
  return best;
}

const MAX_PLANS = 40, MAX_PLAN_LIFTS = 20;
/** Workouts the person built: a name and the lifts in order. */
export function cleanPlans(raw: unknown): LiftPlan[] {
  if (!Array.isArray(raw)) return [];
  const out: LiftPlan[] = [];
  for (const p of raw) {
    if (!p || typeof p !== 'object' || typeof p.id !== 'string' || !Array.isArray(p.lifts)) continue;
    const name = text(p.name, 40), lifts = [...new Set<string>(p.lifts.map((x: unknown) => text(x, 60)).filter(Boolean))].slice(0, MAX_PLAN_LIFTS);
    if (name && lifts.length) out.push({ id: p.id.slice(0, 40), name, lifts });
  }
  return out.slice(-MAX_PLANS);
}
export function savePlan(s: State, plan: LiftPlan) {
  const list = s.liftPlans || [], i = list.findIndex(p => p.id === plan.id);
  s.liftPlans = (i < 0 ? [...list, plan] : list.map(p => (p.id === plan.id ? plan : p))).slice(-MAX_PLANS);
}
export function deletePlan(s: State, id: string) { s.liftPlans = (s.liftPlans || []).filter(p => p.id !== id); }

export const REST_DEFAULT = 90;
export const REST_CHOICES = [0, 30, 45, 60, 90, 120, 150, 180, 240, 300];
/** Rest after a set, in seconds, remembered per lift. */
export function cleanRest(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>).slice(-300)) if (typeof v === 'number' && v >= 0 && v <= 600) out[k.slice(0, 60)] = Math.round(v);
  return out;
}
export const restFor = (s: State, name: string) => s.liftRest?.[name.toLowerCase()] ?? REST_DEFAULT;
