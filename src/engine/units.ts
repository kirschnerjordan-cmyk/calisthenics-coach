// Units are fixed: kilograms and kilometers.

export const r1 = (n: number) => Math.round(n * 10) / 10;
export const r2 = (n: number) => Math.round(n * 100) / 100;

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
