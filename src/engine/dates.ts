// Date helpers. Dates are plain YYYY-MM-DD strings in the America/New_York time zone.

const pad = (n: number) => String(n).padStart(2, '0');
const NY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' });

export function toStr(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function parseD(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function todayStr(now = new Date()): string { return NY.format(now); }
export function addDays(s: string, n: number): string {
  const d = parseD(s); d.setDate(d.getDate() + n); return toStr(d);
}
export function dowOf(s: string): number { return parseD(s).getDay(); }
/** Weeks run Sunday to Saturday. Returns the Sunday on or before the date. */
export function weekStart(s: string): string { return addDays(s, -dowOf(s)); }
export function fmt(s: string, o: Intl.DateTimeFormatOptions): string {
  return parseD(s).toLocaleDateString('en-US', o);
}
export const fmtShort = (s: string) => fmt(s, { month: 'short', day: 'numeric' });
export const isDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && toStr(parseD(s)) === s;

export function uid(): string {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
}
