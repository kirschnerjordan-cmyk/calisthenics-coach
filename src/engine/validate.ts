import { isDate } from './dates';
import type { State, Units } from './types';
import { METRIC, dOut, fmtH, wOut } from './units';

// Sensible ranges for everything a person can type in. A set that was done has at least 1 rep or 1 second.
// These are only checked when something is typed: older saves and imports that hold a 0 or a decimal still load.
export const RANGE = {
  reps: [1, 500], sec: [1, 3600], kg: [0, 500], weightKg: [30, 250], heightCm: [100, 250], km: [0.01, 100], durSec: [1, 86400],
} as const;
const LABEL: Record<keyof typeof RANGE, string> = { reps: 'Reps', sec: 'Seconds', kg: 'Weight', weightKg: 'Body weight', heightCm: 'Height', km: 'Distance', durSec: 'Duration' };
const UNIT: Record<keyof typeof RANGE, string> = { reps: '', sec: ' s', kg: ' kg', weightKg: ' kg', heightCm: ' cm', km: ' km', durSec: ' s' };

/** Returns an inline message when the value is missing or outside its range, otherwise null. */
export function check(kind: keyof typeof RANGE, v: number | null, u: Units = METRIC): string | null {
  const [lo, hi] = RANGE[kind];
  if (v == null || !isFinite(v)) return `Enter a number for ${LABEL[kind].toLowerCase()}.`;
  if (v < lo - 1e-6 || v > hi + 1e-6) {
    const show = kind === 'kg' || kind === 'weightKg' ? [Math.ceil(wOut(lo, u)), Math.floor(wOut(hi, u)), ` ${u.w}`] : kind === 'km' ? [dOut(lo, u), dOut(hi, u), ` ${u.d}`]
      : kind === 'heightCm' && u.h === 'ft' ? [fmtH(lo, u), fmtH(hi, u), ''] : [lo, hi, UNIT[kind]];
    return `${LABEL[kind]} must be between ${show[0]} and ${show[1]}${show[2]}.`;
  }
  if (kind === 'reps' && !Number.isInteger(v)) return 'Reps must be a whole number.';
  return null;
}
export const num = (s: string): number | null => (s.trim() === '' || isNaN(+s.replace(',', '.')) ? null : +s.replace(',', '.'));

const isObj = (x: unknown): x is Record<string, any> => !!x && typeof x === 'object' && !Array.isArray(x);

/** Checks an imported file. Accepts this app's export and saves from earlier versions. */
export function parseImport(text: string): { state: Partial<State> } | { error: string } {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return { error: 'That file is not valid JSON. Choose a file exported from this app.' }; }
  const data = isObj(raw) && isObj(raw.data) ? raw.data : raw;
  if (!isObj(data) || !Array.isArray(data.logs) || !isObj(data.profile)) return { error: 'That file does not look like a FlexIQ export.' };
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
