import { addDays, todayStr } from './dates';
import type { State } from './types';

/** One stretch. `sides` stretches are held on the left, then on the right. */
export interface Stretch { id: string; n: string; cue: string; sec: number; sides?: boolean }

export const STRETCHES: Stretch[] = [
  { id: 'neck', n: 'Neck circles', cue: 'Slow half circles, ear to shoulder and back. No rolling the head backward.', sec: 30 },
  { id: 'arms', n: 'Arm circles', cue: 'Big slow circles, forward then backward. Keep the ribs down.', sec: 30 },
  { id: 'wrists', n: 'Wrist stretch', cue: 'Hands on the floor, fingers pointing back toward your knees. Lean back gently, then flip palms up.', sec: 40 },
  { id: 'chest', n: 'Doorway chest stretch', cue: 'Forearm on a door frame at shoulder height. Step through until you feel the front of the shoulder.', sec: 30, sides: true },
  { id: 'cross', n: 'Cross-body shoulder', cue: 'Pull one arm across your chest with the other hand. Shoulder stays down.', sec: 30, sides: true },
  { id: 'catcow', n: 'Cat-cow', cue: 'On hands and knees. Round the back up, then let it sink, with slow breaths.', sec: 40 },
  { id: 'child', n: 'Child’s pose reach', cue: 'Hips back to heels, arms long in front. Walk the hands to one side, then the other.', sec: 40 },
  { id: 'hipflex', n: 'Kneeling hip flexor', cue: 'Half kneel. Squeeze the back glute and shift forward until the front of the hip stretches.', sec: 30, sides: true },
  { id: 'pike', n: 'Standing pike fold', cue: 'Soft knees, fold from the hips and let the head hang. Straighten the legs a little at a time.', sec: 40 },
  { id: 'squat', n: 'Deep squat hold', cue: 'Feet shoulder width, heels down, elbows pushing the knees out. Hold a door frame if you need to.', sec: 40 },
];

export type RoutineId = 'full' | 'quick';
export const ROUTINES: Record<RoutineId, { n: string; ids: string[] }> = {
  full: { n: 'Full stretch', ids: STRETCHES.map(s => s.id) },
  quick: { n: 'Quick stretch', ids: ['wrists', 'catcow', 'hipflex', 'pike', 'squat'] },
};

/** A timed step of a routine: one stretch, or one side of a two-sided stretch. */
export interface Step { s: Stretch; side?: 'Left side' | 'Right side'; sec: number }

export function steps(r: RoutineId): Step[] {
  const out: Step[] = [];
  for (const id of ROUTINES[r].ids) {
    const s = STRETCHES.find(x => x.id === id)!;
    if (s.sides) out.push({ s, side: 'Left side', sec: s.sec }, { s, side: 'Right side', sec: s.sec });
    else out.push({ s, sec: s.sec });
  }
  return out;
}

export const minutesOf = (r: RoutineId) => Math.round(steps(r).reduce((t, x) => t + x.sec, 0) / 60);

/** Days in a row with a stretch, counting back from today (or yesterday, if today is not done yet). */
export function stretchStreak(S: State, today = todayStr()): number {
  const days = new Set(S.stretch);
  let d = days.has(today) ? today : addDays(today, -1), n = 0;
  while (days.has(d)) { n++; d = addDays(d, -1); }
  return n;
}
