import core from '../data/core.json';
import ex1 from '../data/ex1.json';
import ex2 from '../data/ex2.json';
import ex3 from '../data/ex3.json';
import ex4 from '../data/ex4.json';

const lib: any = { ...core, ex: { ...ex1, ...ex2, ...ex3, ...ex4 } };
import type { Exercise, Skill, State } from './types';

// Exercise library, skills and the starting plan, taken from the original app.
export const EX: Record<string, Exercise & { adv?: { sets: number; val: number }; step?: number }> = (lib as any).ex;
export const SKILLS: Record<string, Skill> = (lib as any).skills;
export const SKILL_DIFF: Record<string, number> = (lib as any).skillDiff;
export const EQUIP: [string, string, boolean][] = (lib as any).equip;
export const PLACE_LIST: Record<string, string[]> = (lib as any).placeList;
export const PLACE_LBL: Record<string, string> = { gym: 'Gym', park: 'Park', room: 'Room' };
export const RUN_DEF = (lib as any).runDef as Record<'km' | 'mi', { dist: number[]; time: number[] }>;

export function defaultState(): State {
  const d = JSON.parse(JSON.stringify((lib as any).def));
  d.logs = []; d.running = { runs: [], unit: 'km' };
  d.profile = { name: '', heightCm: 175, weightKg: 70, wUnit: 'kg', hUnit: 'cm' };
  d.updatedAt = 0;
  return d;
}

const UNKNOWN: Exercise = { id: '?', n: 'Unknown exercise', t: 'reps' };

export function exOf(S: State, id: string): Exercise & { adv?: { sets: number; val: number }; step?: number } {
  return EX[id] || (S.customExercises || []).find(x => x.id === id) || { ...UNKNOWN, id, n: id };
}
export const isTimeEx = (S: State, id: string) => exOf(S, id).t === 'time';

export function skillDef(S: State, k: string): (Skill & { id: string }) | null {
  if (SKILLS[k]) return { ...SKILLS[k], id: k };
  const c = (S.customSkills || []).find(x => x.id === k);
  return c || null;
}
export function allSkillKeys(S: State): string[] {
  return Object.keys(SKILLS).concat((S.customSkills || []).map(c => c.id));
}
export function skillDiff(S: State, k: string): number {
  return SKILL_DIFF[k] ?? skillDef(S, k)?.diff ?? 5;
}
