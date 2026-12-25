// The weights library: every lift, where it is filed, and the figure that shows it. Built by tools/lifts/build.py.
import rows from '../data/lifts.json';
import { EX } from './library';
import { loadCatalog } from './catalog';
import type { State } from './types';

export type Group = 'chest' | 'back' | 'shoulders' | 'arms' | 'legs' | 'core';
export type Gear = 'barbell' | 'dumbbell' | 'cable' | 'machine' | 'kettlebell' | 'body' | 'other';

/** `fig` is the figure shown. `exact` is false when the figure is the closest match, not this very lift. */
export interface Lift { n: string; group: Group; muscle: string; gear: Gear; fig: string; exact: boolean; also: string[] }

export const GROUPS: [Group, string][] = [['chest', 'Chest'], ['back', 'Back'], ['shoulders', 'Shoulders'], ['arms', 'Arms'], ['legs', 'Legs'], ['core', 'Core']];
export const GEAR: [Gear, string][] = [['barbell', 'Barbell'], ['dumbbell', 'Dumbbell'], ['cable', 'Cable'], ['machine', 'Machine'], ['kettlebell', 'Kettlebell'], ['body', 'Bodyweight'], ['other', 'Other']];
const GEAR_NAME = Object.fromEntries(GEAR) as Record<Gear, string>;

export const LIFTS: Lift[] = (rows as unknown as [string, Group, string, Gear, string, number, string[]?][])
  .map(([n, group, muscle, gear, fig, exact, also]) => ({ n, group, muscle, gear, fig, exact: !!exact, also: also || [] }));

const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const BY_NAME = new Map<string, Lift>();
for (const l of LIFTS) for (const n of [l.n, ...l.also]) if (!BY_NAME.has(key(n))) BY_NAME.set(key(n), l);

/** The library lift with this name, or null for a lift the person named themselves. */
export const findLift = (name: string): Lift | null => BY_NAME.get(key(name)) || null;

/** "Quadriceps · Barbell" */
export const liftLine = (l: Lift) => `${l.muscle[0].toUpperCase()}${l.muscle.slice(1)} · ${GEAR_NAME[l.gear]}`;

/** Lifts that match what was typed and the chosen filters. Lifts with their own figure come first. */
export function searchLifts(q: string, group: Group | null, gear: Gear | null): Lift[] {
  const words = key(q).split(' ').filter(Boolean);
  const hit = (l: Lift) => {
    if (group && l.group !== group) return false;
    if (gear && l.gear !== gear) return false;
    if (!words.length) return true;
    const text = ` ${key([l.n, ...l.also, l.muscle, GEAR_NAME[l.gear]].join(' '))}`;
    return words.every(w => text.includes(` ${w}`));
  };
  const name = key(q);
  const rank = (l: Lift) => (key(l.n) === name ? 0 : l.exact ? 1 : 2);
  return LIFTS.filter(hit).sort((a, b) => rank(a) - rank(b) || a.n.localeCompare(b.n));
}

/** Written steps and common mistakes for a lift. Lifts with their own figure carry them; the rest come from the big catalog. */
export async function liftHow(l: Lift): Promise<{ steps: string[]; mistakes: string[] }> {
  const own = EX[l.fig];
  if (l.exact && own?.i?.length) return { steps: own.i, mistakes: own.x || [] };
  const look = await loadCatalog();
  for (const n of [l.n, ...l.also]) { const r = look(n, false); if (r.found?.how.length) return { steps: r.found.how, mistakes: [] }; }
  return { steps: [], mistakes: [] };
}

const MAX_MINE = 200;
/** Names of lifts the person added themselves. */
export function cleanMyLifts(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>(), out: string[] = [];
  for (const x of raw) {
    if (typeof x !== 'string') continue;
    const n = x.trim().slice(0, 60), k = key(n);
    if (n.length < 3 || !k || seen.has(k) || BY_NAME.has(k)) continue;
    seen.add(k); out.push(n);
  }
  return out.slice(-MAX_MINE);
}
/** Saves a lift the library doesn't have. Returns false when the library or the person's list already has it. */
export function addMyLift(s: State, name: string): boolean {
  const n = name.trim().slice(0, 60), k = key(n);
  if (n.length < 3 || !k || BY_NAME.has(k) || (s.myLifts || []).some(m => key(m) === k)) return false;
  s.myLifts = [...(s.myLifts || []), n].slice(-MAX_MINE);
  return true;
}
export const removeMyLift = (s: State, name: string) => { s.myLifts = (s.myLifts || []).filter(m => key(m) !== key(name)); };
