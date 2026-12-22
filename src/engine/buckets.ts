import { addDays, fmt, parseD, toStr, weekStart } from './dates';

// Groups per-day counts into the bars of a chart.

export type Range = '30d' | '12w' | '12m';
export interface Bucket { from: string; label: string; long: string }

/** The bars of a range, oldest first, ending with the one that holds `today`. */
export function buckets(range: Range, today: string): Bucket[] {
  if (range === '30d') return Array.from({ length: 30 }, (_, i) => { const d = addDays(today, i - 29); return { from: d, label: fmt(d, { month: 'short', day: 'numeric' }), long: fmt(d, { weekday: 'short', month: 'short', day: 'numeric' }) }; });
  if (range === '12w') return Array.from({ length: 12 }, (_, i) => { const d = addDays(weekStart(today), (i - 11) * 7); const l = fmt(d, { month: 'short', day: 'numeric' }); return { from: d, label: l, long: `Week of ${l}` }; });
  const t = parseD(today);
  return Array.from({ length: 12 }, (_, i) => { const d = toStr(new Date(t.getFullYear(), t.getMonth() - 11 + i, 1)); return { from: d, label: fmt(d, { month: 'short' }), long: fmt(d, { month: 'long', year: 'numeric' }) }; });
}
/** Sums per-day counts into the buckets. Days before the first bucket are left out; later days fall in the last one. */
export function sumInto(b: Bucket[], days: Record<string, number> = {}): number[] {
  const out = b.map(() => 0);
  for (const [d, n] of Object.entries(days)) { let i = b.length - 1; while (i >= 0 && b[i].from > d) i--; if (i >= 0) out[i] += n; }
  return out;
}
/** The total at the end of each bucket, worked backwards from today's total. */
export function runningTotal(perBucket: number[], total: number): number[] {
  const out = [...perBucket]; let left = total;
  for (let i = out.length - 1; i >= 0; i--) { out[i] = left; left -= perBucket[i]; }
  return out;
}
/** A clean axis top with whole-number ticks: 0, half, top. */
export function niceMax(max: number): number {
  if (max <= 2) return 2; if (max <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 6, 8, 10].map(k => k * p).find(v => v >= max && v % 2 === 0) ?? 10 * p;
}
