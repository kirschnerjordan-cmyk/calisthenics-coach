// Units. Everything is stored in km, kg and cm; conversion only happens on screen.

export const MI_KM = 1.609344;
export const LB_PER_KG = 2.20462262;

export type DistUnit = 'km' | 'mi';

export const unitKm = (u: DistUnit) => (u === 'mi' ? MI_KM : 1);
export const kmTo = (km: number, u: DistUnit) => km / unitKm(u);
export const toKm = (v: number, u: DistUnit) => v * unitKm(u);

export const r1 = (n: number) => Math.round(n * 10) / 10;
export const r2 = (n: number) => Math.round(n * 100) / 100;

/** 75 -> "1:15", 3725 -> "1:02:05" */
export function hms(sec: number | null | undefined): string {
  if (sec == null || !isFinite(sec)) return '—';
  const s = Math.round(sec), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`;
}
/** Seconds per unit -> "5:32" */
export const pace = (secPerUnit: number | null | undefined) => (secPerUnit && isFinite(secPerUnit) ? hms(secPerUnit) : '—');

/** "1:05:00" -> 3900, "6:30" -> 390, "45" -> 45. Returns null when empty or invalid. */
export function parseHMS(v: string | null | undefined): number | null {
  if (!v) return null;
  const p = String(v).trim().split(':').map(x => x.trim());
  if (p.some(x => x === '' || isNaN(+x))) return null;
  const n = p.map(Number);
  const s = n.length === 3 ? n[0] * 3600 + n[1] * 60 + n[2] : n.length === 2 ? n[0] * 60 + n[1] : n[0];
  return s > 0 ? s : null;
}

export function showWeight(kg: number, u: 'kg' | 'lb' = 'kg'): string {
  return u === 'lb' ? `${r1(kg * LB_PER_KG)} lb` : `${r1(kg)} kg`;
}
export function showHeight(cm: number, u: 'cm' | 'ft' = 'cm'): string {
  if (u === 'cm') return `${Math.round(cm)} cm`;
  const tot = cm / 2.54; let ft = Math.floor(tot / 12), inch = Math.round(tot - ft * 12);
  if (inch === 12) { ft++; inch = 0; }
  return `${ft}′${inch}″`;
}
