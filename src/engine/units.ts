import type { Units } from './types';

// Everything is stored in kilograms, centimeters and kilometers. These helpers convert only for showing and typing.

export const METRIC: Units = { w: 'kg', h: 'cm', d: 'km' };
export const LB = 2.2046226218, MI = 1.609344, YD = 0.0009144;

export const r1 = (n: number) => Math.round(n * 10) / 10;
export const r2 = (n: number) => Math.round(n * 100) / 100;
/** "1 rep", "8 reps". */
export const repsText = (n: number | string) => `${n} ${+n === 1 ? 'rep' : 'reps'}`;
const r3 = (n: number) => Math.round(n * 1000) / 1000;

export function cleanUnits(x: any): Units {
  return { w: x?.w === 'lb' ? 'lb' : 'kg', h: x?.h === 'ft' ? 'ft' : 'cm', d: x?.d === 'mi' ? 'mi' : 'km' };
}

// ---------- weight ----------
export const wOut = (kg: number, u: Units) => r1(u.w === 'lb' ? kg * LB : kg);
export const wIn = (v: number, u: Units) => (u.w === 'lb' ? r3(v / LB) : v);
export const fmtW = (kg: number, u: Units = METRIC) => `${wOut(kg, u)} ${u.w}`;

// ---------- height ----------
export const ftIn = (cm: number) => { const t = Math.round(cm / 2.54); return { ft: Math.floor(t / 12), inch: t % 12 }; };
export const fromFtIn = (ft: number, inch: number) => r1((ft * 12 + inch) * 2.54);
export function fmtH(cm: number, u: Units = METRIC) { if (u.h === 'cm') return `${r1(cm)} cm`; const { ft, inch } = ftIn(cm); return `${ft}′${inch}″`; }

// ---------- distance ----------
export const dOut = (km: number, u: Units) => r2(u.d === 'mi' ? km / MI : km);
export const dIn = (v: number, u: Units) => (u.d === 'mi' ? r3(v * MI) : v);
export const fmtD = (km: number, u: Units = METRIC) => `${dOut(km, u)} ${u.d}`;
/** One kilometer or one mile, in kilometers. */
export const unitKm = (u: Units) => (u.d === 'mi' ? MI : 1);

/** 75 -> "1:15", 3725 -> "1:02:05" */
export function hms(sec: number | null | undefined): string {
  if (sec == null || !isFinite(sec)) return '—';
  const s = Math.round(sec), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`;
}

/** "1:05:00" -> 3900, "6:30" -> 390, "45" -> 45 (seconds). Returns null when empty or invalid. */
export function parseHMS(v: string | null | undefined): number | null {
  if (!v) return null;
  const p = String(v).trim().split(':').map(x => x.trim());
  if (p.length > 3 || p.some(x => x === '' || !/^\d+$/.test(x))) return null;
  const n = p.map(Number);
  if (p.length > 1 && n.slice(1).some(x => x > 59)) return null;
  const s = n.length === 3 ? n[0] * 3600 + n[1] * 60 + n[2] : n.length === 2 ? n[0] * 60 + n[1] : n[0];
  return s > 0 ? s : null;
}
