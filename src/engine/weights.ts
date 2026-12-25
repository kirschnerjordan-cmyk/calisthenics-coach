// Weight training: gym sessions logged as sets of reps and kilograms. Stored in kg, shown in the person's unit.
import { isDate } from './dates';
import type { State, WeightEntry, WeightLog, WeightSet } from './types';

/** The gym split the person trains, with the lifts each session starts from. */
export const SPLITS: { name: string; lifts: string[] }[] = [
  { name: 'Chest & Back', lifts: ['Bench press', 'Incline dumbbell press', 'Cable crossover', 'Lat pulldown', 'Seated cable row', 'Dumbbell row'] },
  { name: 'Shoulders & Arms', lifts: ['Overhead press', 'Lateral raise', 'Rear delt fly', 'Barbell curl', 'Hammer curl', 'Triceps pushdown'] },
  { name: 'Push', lifts: ['Bench press', 'Overhead press', 'Incline dumbbell press', 'Lateral raise', 'Triceps pushdown', 'Skull crusher'] },
  { name: 'Pull', lifts: ['Lat pulldown', 'Seated cable row', 'Face pull', 'Barbell curl', 'Hammer curl', 'Rear delt fly'] },
  { name: 'Legs', lifts: ['Squat', 'Leg press', 'Romanian deadlift', 'Leg extension', 'Leg curl', 'Calf raise'] },
];

/** Names offered in the exercise box. Anything else can be typed in. */
export const LIFT_NAMES = [...new Set(SPLITS.flatMap(s => s.lifts))].sort();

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
      const name = text(e.name, 40);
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
