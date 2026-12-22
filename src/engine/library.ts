import core from '../data/core.json';
import ex1 from '../data/ex1.json';
import ex2 from '../data/ex2.json';
import ex3 from '../data/ex3.json';
import ex4 from '../data/ex4.json';
import ex5 from '../data/ex5.json';

const lib: any = { ...core, ex: { ...ex1, ...ex2, ...ex3, ...ex4, ...ex5 } };
import type { Exercise, Skill, State } from './types';
import { todayStr } from './dates';
import { METRIC } from './units';

// Exercise library, skills and the starting plan, taken from the original app.
export const EX: Record<string, Exercise> = (lib as any).ex;
export const SKILLS: Record<string, Skill> = (lib as any).skills;
const SKILL_DIFF: Record<string, number> = (lib as any).skillDiff;

/** The sample plan and sample workouts. Guests start from this; signed-in users start from `blankState`. */
export function sampleState(): State {
  const d = JSON.parse(JSON.stringify((lib as any).def));
  return {
    ...d, v: 2, updatedAt: 0, logs: [], running: { runs: [] }, bw: [], stretch: [], myStretches: [], myRoutines: [], stretchKg: {}, stretchLog: [], calDays: [3, 6, 0], cardioDays: [], programStart: todayStr(),
    profile: { name: '', heightCm: null, weightKg: 70 },
    settings: { theme: 'dark', sound: true, vibrate: true, look: 2, units: { ...METRIC } },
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
export function allSkillKeys(S: State): string[] {
  return Object.keys(SKILLS).concat((S.customSkills || []).map(c => c.id));
}
/** All skills, easiest first. */
export function skillsByDifficulty(S: State): string[] {
  const diff = (k: string) => SKILL_DIFF[k] ?? skillDef(S, k)?.diff ?? 5;
  return allSkillKeys(S).sort((a, b) => diff(a) - diff(b));
}
