// The exercise library for the Weights tab: every lift, where it is filed, and its figure if it has one. Built by tools/lifts/build.py.
import rows from '../data/lifts.json';
import { EX } from './library';
import { catalogSteps, loadCatalog } from './catalog';
import type { State } from './types';

export type Group = 'chest' | 'back' | 'shoulders' | 'arms' | 'legs' | 'core';
export type Gear = 'barbell' | 'dumbbell' | 'cable' | 'machine' | 'kettlebell' | 'body' | 'bands' | 'medball' | 'ball' | 'other';
export type Kind = 'strength' | 'olympic' | 'strongman' | 'plyo';

/** `fig` is this lift's own moving figure, or '' when there is no video for it yet. A near match is never shown instead. */
export interface Lift { n: string; group: Group; muscle: string; gear: Gear; fig: string; kind: Kind; also: string[] }

export const GROUPS: [Group, string][] = [['chest', 'Chest'], ['back', 'Back'], ['shoulders', 'Shoulders'], ['arms', 'Arms'], ['legs', 'Legs'], ['core', 'Core']];
export const GEAR: [Gear, string][] = [['barbell', 'Barbell'], ['dumbbell', 'Dumbbell'], ['cable', 'Cable'], ['machine', 'Machine'], ['kettlebell', 'Kettlebell'], ['body', 'Bodyweight'], ['bands', 'Bands'], ['medball', 'Medicine ball'], ['ball', 'Exercise ball'], ['other', 'Other']];
export const KINDS: [Kind, string][] = [['strength', 'Strength'], ['olympic', 'Olympic lifting'], ['plyo', 'Jumps and power'], ['strongman', 'Strongman']];
const GEAR_NAME = Object.fromEntries(GEAR) as Record<Gear, string>;

export const LIFTS: Lift[] = (rows as unknown as [string, Group, string, Gear, string, Kind, string[]?][])
  .map(([n, group, muscle, gear, fig, kind, also]) => ({ n, group, muscle, gear, fig, kind, also: also || [] }));
/** How many lifts have their own moving figure. */
export const WITH_VIDEO = LIFTS.filter(l => l.fig).length;

const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const BY_NAME = new Map<string, Lift>();
for (const l of LIFTS) for (const n of [l.n, ...l.also]) if (!BY_NAME.has(key(n))) BY_NAME.set(key(n), l);

/** The library lift with this name, or null for a lift the person named themselves. */
export const findLift = (name: string): Lift | null => BY_NAME.get(key(name)) || null;

/** "Quadriceps · Barbell" */
export const liftLine = (l: Lift) => `${l.muscle[0].toUpperCase()}${l.muscle.slice(1)} · ${GEAR_NAME[l.gear]}`;

export interface Filter { group?: Group | null; gear?: Gear | null; kind?: Kind | null; video?: boolean }
/** Lifts that match what was typed and the chosen filters. Lifts with a video come first. */
export function searchLifts(q: string, f: Filter = {}): Lift[] {
  const words = key(q).split(' ').filter(Boolean);
  const hit = (l: Lift) => {
    if (f.group && l.group !== f.group) return false;
    if (f.gear && l.gear !== f.gear) return false;
    if (f.kind && l.kind !== f.kind) return false;
    if (f.video && !l.fig) return false;
    if (!words.length) return true;
    const text = ` ${key([l.n, ...l.also, l.muscle, GEAR_NAME[l.gear]].join(' '))}`;
    return words.every(w => text.includes(` ${w}`));
  };
  const name = key(q);
  const rank = (l: Lift) => (key(l.n) === name ? 0 : l.fig ? 1 : 2);
  return LIFTS.filter(hit).sort((a, b) => rank(a) - rank(b) || a.n.localeCompare(b.n));
}

/** Written steps and common mistakes for a lift. The first lifts carry them; the rest come from the big catalog and the library figures, both loaded when needed. */
export async function liftHow(l: Lift): Promise<{ steps: string[]; mistakes: string[] }> {
  const own = l.fig ? EX[l.fig] : undefined;
  if (own?.i?.length) return { steps: own.i, mistakes: own.x || [] };
  const mistakes = l.fig ? (await import('../data/libfigs.json').then(m => (m.default as unknown as Record<string, { x: string[] }>)[l.fig]?.x, () => undefined)) || [] : [];
  const steps = await catalogSteps(l.n);
  if (steps.length) return { steps, mistakes };
  const look = await loadCatalog();
  for (const n of [l.n, ...l.also]) { const r = look(n, false); if (r.found?.how.length) return { steps: r.found.how, mistakes }; }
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
