// Local-date helpers. Dates are plain YYYY-MM-DD strings in the user's time zone.

const pad = (n: number) => String(n).padStart(2, '0');

export function toStr(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function parseD(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function todayStr(): string { return toStr(new Date()); }
export function addDays(s: string, n: number): string {
  const d = parseD(s); d.setDate(d.getDate() + n); return toStr(d);
}
export function dowOf(s: string): number { return parseD(s).getDay(); }
/** Weeks start on Sunday, as in the original app. */
export function sundayOf(s: string): string { return addDays(s, -dowOf(s)); }
export function daysBetween(a: string, b: string): number {
  return Math.round((parseD(b).getTime() - parseD(a).getTime()) / 864e5);
}
export function fmt(s: string, o: Intl.DateTimeFormatOptions): string {
  return parseD(s).toLocaleDateString(undefined, o);
}
export const fmtShort = (s: string) => fmt(s, { month: 'short', day: 'numeric' });

export function uid(): string {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
}
