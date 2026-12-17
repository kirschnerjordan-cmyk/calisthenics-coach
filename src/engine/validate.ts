import { isDate } from './dates';
import type { State } from './types';

// Sensible ranges for everything a person can type in.
export const RANGE = {
  reps: [0, 500], sec: [0, 3600], kg: [0, 500], weightKg: [30, 250], heightCm: [100, 250], km: [0.01, 100], durSec: [1, 86400],
} as const;
const LABEL: Record<keyof typeof RANGE, string> = { reps: 'Reps', sec: 'Seconds', kg: 'Weight', weightKg: 'Body weight', heightCm: 'Height', km: 'Distance', durSec: 'Duration' };
const UNIT: Record<keyof typeof RANGE, string> = { reps: '', sec: ' s', kg: ' kg', weightKg: ' kg', heightCm: ' cm', km: ' km', durSec: ' s' };

/** Returns an inline message when the value is missing or outside its range, otherwise null. */
export function check(kind: keyof typeof RANGE, v: number | null): string | null {
  const [lo, hi] = RANGE[kind];
  if (v == null || !isFinite(v)) return `Enter a number for ${LABEL[kind].toLowerCase()}.`;
  if (v < lo || v > hi) return `${LABEL[kind]} must be between ${lo} and ${hi}${UNIT[kind]}.`;
  return null;
}
export const num = (s: string): number | null => (s.trim() === '' || isNaN(+s.replace(',', '.')) ? null : +s.replace(',', '.'));

const isObj = (x: unknown): x is Record<string, any> => !!x && typeof x === 'object' && !Array.isArray(x);

/** Checks an imported file. Accepts this app's export and saves from earlier versions. */
export function parseImport(text: string): { state: Partial<State> } | { error: string } {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return { error: 'That file is not valid JSON. Choose a file exported from this app.' }; }
  const data = isObj(raw) && isObj(raw.data) ? raw.data : raw;
  if (!isObj(data) || !Array.isArray(data.logs) || !isObj(data.profile)) return { error: 'That file does not look like a Calisthenics Coach export.' };
  for (const l of data.logs) {
    if (!isObj(l) || typeof l.id !== 'string' || !isDate(l.date) || !Array.isArray(l.entries)) return { error: 'A workout in that file has a missing date or sets, so nothing was imported.' };
    for (const e of l.entries) if (!isObj(e) || typeof e.exId !== 'string' || !Array.isArray(e.sets)) return { error: 'A workout in that file has a damaged exercise, so nothing was imported.' };
  }
  const runs = isObj(data.running) ? data.running.runs : [];
  if (!Array.isArray(runs)) return { error: 'The cardio list in that file is damaged, so nothing was imported.' };
  for (const r of runs) if (!isObj(r) || !isDate(r.date) || !(+r.km >= 0) || +r.km > 1000) return { error: 'A cardio session in that file has a bad date or distance, so nothing was imported.' };
  if (data.bw != null && (!Array.isArray(data.bw) || data.bw.some((b: unknown) => !isObj(b) || !isDate(b.date) || check('weightKg', +b.kg)))) return { error: 'A body-weight entry in that file is out of range, so nothing was imported.' };
  return { state: data as Partial<State> };
}
