import { computePRs, doneSets, logSets, pathSkills, skillTree } from './training';
import { OURS } from './baseline';
import type { State } from './types';

/** What each thing is worth. Shown to the person, so the rules and the maths can't disagree. */
export const XP = { log: 50, rep: 1, holdSec: 5, record: 100, step: 150, minute: 1, km: 5, stretch: 50 };

/** One silly typo must not hand out a level. */
const MAX_REPS = 100, MAX_SEC = 600;

/** Where the XP came from, worked out from the logs every time, so it can never drift from what was really done. Steps ticked by the starting check earn nothing. */
export function xpParts(S: State) {
  const logs = S.logs.filter(l => logSets(l) > 0);
  let reps = 0, held = 0;
  for (const l of logs) for (const e of l.entries) if (!e.skipped) for (const s of doneSets(e)) {
    reps += Math.min(MAX_REPS, +(s.reps || 0) || 0);
    held += Math.min(MAX_SEC, +(s.sec || 0) || 0);
  }
  const gym = S.weights || [];
  for (const l of gym) for (const e of l.entries) for (const s of e.sets) reps += Math.min(MAX_REPS, s.reps || 0);
  const records = computePRs(S).events.length;
  const steps = pathSkills(S).reduce((n, k) => n + skillTree(S, k).nodes.filter(x => x.status === 'done' && !OURS.includes(x.note || '')).length, 0);
  const cardio = S.running.runs.reduce((n, r) => n + (r.sec ? r.sec / 60 * XP.minute : (+r.km || 0) * XP.km), 0);
  return [
    { id: 'logs', n: 'Workouts, gym sessions and cardio logged', count: logs.length + gym.length + S.running.runs.length, xp: (logs.length + gym.length + S.running.runs.length) * XP.log },
    { id: 'reps', n: 'Reps', count: reps, xp: reps * XP.rep },
    { id: 'holds', n: 'Seconds held', count: held, xp: Math.floor(held / XP.holdSec) },
    { id: 'records', n: 'Personal records', count: records, xp: records * XP.record },
    { id: 'steps', n: 'Skill steps reached', count: steps, xp: steps * XP.step },
    { id: 'cardio', n: 'Cardio time and distance', count: S.running.runs.length, xp: Math.round(cardio) },
    { id: 'stretch', n: 'Stretch days', count: S.stretch.length, xp: S.stretch.length * XP.stretch },
  ];
}
export const xpOf = (S: State): number => xpParts(S).reduce((n, p) => n + p.xp, 0);

/** Level L starts at 500 * (L - 1)² XP, so even the first level up takes a few sessions. */
export const levelStart = (level: number) => 500 * (level - 1) ** 2;
export function levelOf(xp: number) {
  const level = Math.floor(Math.sqrt(Math.max(0, xp) / 500)) + 1;
  const floor = levelStart(level), next = levelStart(level + 1);
  return { level, into: xp - floor, span: next - floor, toNext: next - xp };
}
