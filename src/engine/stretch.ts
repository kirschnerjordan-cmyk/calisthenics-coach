import { addDays, todayStr } from './dates';
import type { State } from './types';

/** One stretch. `sides` stretches are held on the left, then on the right. */
export interface Stretch { id: string; n: string; cue: string; sec: number; sides?: boolean; reps?: number; rounds?: number }
/** A person's own routine: stretches in order, from the library or their own. */
export interface Routine { id: string; n: string; ids: string[] }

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

export const findStretch = (id: string, own: Stretch[] = []) => STRETCHES.find(x => x.id === id) || own.find(x => x.id === id);
export const routineOf = (id: string, mine: Routine[] = []): { n: string; ids: string[] } | undefined =>
  (Object.hasOwn(ROUTINES, id) ? ROUTINES[id as RoutineId] : mine.find(r => r.id === id));

/** A step of a routine: one stretch, one side of it and one round of it. Counted in reps when `reps` is set, otherwise timed. */
export interface Step { s: Stretch; side?: 'Left side' | 'Right side'; sec: number; reps?: number; round?: string }

export function steps(r: string, mine: Routine[] = [], own: Stretch[] = []): Step[] {
  const out: Step[] = [];
  for (const id of routineOf(r, mine)?.ids || []) {
    const s = findStretch(id, own);
    if (!s) continue;
    const rounds = s.rounds || 1;
    for (let i = 1; i <= rounds; i++) {
      const one: Step = { s, sec: s.reps ? 0 : s.sec, reps: s.reps, round: rounds > 1 ? `Round ${i} of ${rounds}` : undefined };
      if (s.sides) out.push({ ...one, side: 'Left side' }, { ...one, side: 'Right side' });
      else out.push(one);
    }
  }
  return out;
}

/** About how long a routine takes. A rep counts as three seconds. */
export const minutesOf = (r: string, mine: Routine[] = [], own: Stretch[] = []) => Math.max(1, Math.round(steps(r, mine, own).reduce((t, x) => t + (x.reps ? x.reps * 3 : x.sec), 0) / 60));

/** "30 s", "10 reps × 3, each side". */
export const doseOf = (s: Stretch) => `${s.reps ? `${s.reps} reps` : `${s.sec} s`}${s.rounds && s.rounds > 1 ? ` × ${s.rounds}` : ''}${s.sides ? ', each side' : ''}`;

/** Days in a row with a stretch, counting back from today (or yesterday, if today is not done yet). */
export function stretchStreak(S: State, today = todayStr()): number {
  const days = new Set(S.stretch);
  let d = days.has(today) ? today : addDays(today, -1), n = 0;
  while (days.has(d)) { n++; d = addDays(d, -1); }
  return n;
}
