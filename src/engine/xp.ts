import { computePRs, logSets, pathSkills, skillTree } from './training';
import { OURS } from './baseline';
import type { State } from './types';

/** Experience points, worked out from the logs every time, so they can never drift from what was really done. Steps ticked by the starting check earn nothing. */
export function xpOf(S: State): number {
  const sets = S.logs.reduce((n, l) => n + logSets(l), 0);
  const records = computePRs(S).events.length;
  const nodes = pathSkills(S).reduce((n, k) => n + skillTree(S, k).nodes.filter(x => x.status === 'done' && !OURS.includes(x.note || '')).length, 0);
  const km = S.running.runs.reduce((n, r) => n + (+r.km || 0), 0);
  return Math.round(sets * 10 + records * 25 + nodes * 50 + km * 10 + (S.stretch?.length || 0) * 15);
}

/** Level L starts at 100 * (L - 1)² XP, so early levels come quickly. */
export function levelOf(xp: number) {
  const level = Math.floor(Math.sqrt(Math.max(0, xp) / 100)) + 1;
  const floor = 100 * (level - 1) ** 2, next = 100 * level ** 2;
  return { level, into: xp - floor, span: next - floor, toNext: next - xp };
}
