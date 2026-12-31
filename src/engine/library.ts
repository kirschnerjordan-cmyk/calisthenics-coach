import core from '../data/core.json';
import ex1 from '../data/ex1.json';
import ex2 from '../data/ex2.json';
import ex3 from '../data/ex3.json';
import ex4 from '../data/ex4.json';
import ex5 from '../data/ex5.json';
import ex6 from '../data/ex6.json';
import ex7 from '../data/ex7.json';
import ex8 from '../data/ex8.json';
import more from '../data/skills2.json';

const lib: any = { ...core, ex: { ...ex1, ...ex2, ...ex3, ...ex4, ...ex5, ...ex6, ...ex7, ...ex8 } };
import type { Exercise, Skill, State } from './types';
import { todayStr } from './dates';
import { METRIC } from './units';

// Exercise library, skills and the starting plan, taken from the original app.
export const EX: Record<string, Exercise> = (lib as any).ex;
const PLACE = more.place as Record<string, string>;
const SKILL_DIFF: Record<string, number> = (lib as any).skillDiff;
/** Every built-in skill. The first 25 come from core.json; skills2.json holds the rest and says where each of those 25 is filed. */
export const SKILLS: Record<string, Skill> = {
  ...Object.fromEntries(Object.entries((lib as any).skills as Record<string, Skill>).map(([k, s]) => { const [cat, sub] = PLACE[k].split('/'); return [k, { ...s, cat: cat as Cat, sub, diff: SKILL_DIFF[k] }]; })),
  ...(more.skills as unknown as Record<string, Skill>),
};

// ---------- how the skill library is organized: category, then type of move, then level ----------
export type Cat = 'push' | 'pull' | 'core' | 'legs' | 'balance' | 'tricks' | 'plyo' | 'rings';
export const CATS: { id: Cat; n: string; about: string; pic: string; subs: string[] }[] = [
  { id: 'push', n: 'Push', about: 'Chest, shoulders and triceps', pic: 'full_planche', subs: ['Push-ups', 'Dips', 'Planche'] },
  { id: 'pull', n: 'Pull', about: 'Back, biceps and grip', pic: 'strict_pullup', subs: ['Pull-ups & muscle-ups', 'Hangs & rows', 'Levers'] },
  { id: 'core', n: 'Abs & core', about: 'Abs, obliques and lower back', pic: 'full_lsit', subs: ['Floor abs', 'Hanging abs', 'Planks & stability', 'L-sits & flags'] },
  { id: 'legs', n: 'Legs', about: 'Quads, glutes, hamstrings and calves', pic: 'pistol_squat', subs: ['Squats & lunges', 'Single leg', 'Holds', 'Glutes, hamstrings & calves'] },
  { id: 'plyo', n: 'Plyometrics', about: 'Jumps, hops, bounds and explosive moves', pic: 'box_jump', subs: ['Jumps', 'Hops & bounds', 'Box', 'Upper body'] },
  { id: 'rings', n: 'Rings', about: 'Supports, dips, pulls and levers on gymnastic rings', pic: 'ring_lsit', subs: ['Support & dips', 'Pulls & rows', 'Push-ups & core', 'Levers & hangs'] },
  { id: 'balance', n: 'Handstands', about: 'Handstands and arm balances', pic: 'freestanding_hs', subs: ['Handstands', 'Handstand push-ups', 'Arm balances'] },
  { id: 'tricks', n: 'Flips & tricks', about: 'Backflips, rolls, cartwheels and bar tricks', pic: 'layout_backflip', subs: ['Rolls & cartwheels', 'Handsprings & kip-ups', 'Flips', 'Bar tricks'] },
];
export type Level = 'Beginner' | 'Intermediate' | 'Advanced' | 'Elite';
export const LEVELS: Level[] = ['Beginner', 'Intermediate', 'Advanced', 'Elite'];
export const levelName = (diff = 5): Level => LEVELS[diff <= 2 ? 0 : diff <= 5 ? 1 : diff <= 8 ? 2 : 3];

/** The sample plan and sample workouts. Guests start from this; signed-in users start from `blankState`. */
export function sampleState(): State {
  const d = JSON.parse(JSON.stringify((lib as any).def));
  return {
    ...d, v: 2, updatedAt: 0, logs: [], running: { runs: [] }, bw: [], stretch: [], myStretches: [], myRoutines: [], stretchKg: {}, stretchLog: [], weights: [], myLifts: [], liftPlans: [], liftRest: {}, myDays: {}, calDays: [3, 6, 0], cardioDays: [], programStart: todayStr(),
    profile: { name: '', heightCm: null, weightKg: null },
    settings: { theme: 'dark', sound: true, volume: 70, vibrate: true, look: 2, units: { ...METRIC } },
  };
}

/** An empty account: no plan and no chosen skills until first-time setup builds them. */
export function blankState(): State {
  const d = sampleState();
  const schedule: State['schedule'] = {};
  for (let i = 0; i < 7; i++) schedule[String(i)] = { cal: null };
  return { ...d, sessions: {}, schedule, calDays: [3, 6, 0], skillOrder: [], skills: {}, setupDone: false };
}

const UNKNOWN: Exercise = { id: '?', n: 'Unknown exercise', t: 'reps' };

/** A readable name for an exercise the app no longer lists: 'lat_pulldown' reads 'Lat pulldown'. */
const nameFromId = (id: string) => { const t = id.replace(/^(my|x)_/, '').replace(/_/g, ' ').trim(); return t ? t[0].toUpperCase() + t.slice(1) : id; };
export function exOf(S: State, id: string): Exercise {
  return (Object.hasOwn(EX, id) && EX[id]) || (S.customExercises || []).find(x => x.id === id) || { ...UNKNOWN, id, n: nameFromId(id) };
}
export const isTimeEx = (S: State, id: string) => exOf(S, id).t === 'time';

export function skillDef(S: State, k: string): (Skill & { id: string }) | null {
  if (Object.hasOwn(SKILLS, k)) return { ...SKILLS[k], id: k };
  const c = (S.customSkills || []).find(x => x.id === k);
  return c || null;
}
/**
 * The Flexibility section is gone: stretching lives on the Stretch tab. Its skills stay defined so a path someone
 * already chose keeps working, but they are not listed, searched or offered to anyone else.
 */
export const isRetired = (k: string) => Object.hasOwn(SKILLS, k) && SKILLS[k].cat === 'flex';
export function allSkillKeys(S: State): string[] {
  const chosen = (k: string) => (S.skillOrder || []).includes(k) || !!S.skills?.[k]?.active;
  return Object.keys(SKILLS).filter(k => !isRetired(k) || chosen(k)).concat((S.customSkills || []).map(c => c.id));
}
/** All skills, easiest first. */
export function skillsByDifficulty(S: State): string[] {
  const diff = (k: string) => skillDef(S, k)?.diff ?? 5;
  return allSkillKeys(S).sort((a, b) => diff(a) - diff(b));
}
