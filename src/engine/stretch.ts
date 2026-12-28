import { repsText } from './units';
import { addDays, todayStr } from './dates';
import type { State } from './types';

/** One stretch. `sides` stretches are held on the left, then on the right. */
export interface Stretch {
  id: string; n: string; cue: string; sec: number; sides?: boolean; reps?: number; rounds?: number;
  /** Set for the person's own: the figure that shows it ('' when there is none) and the written how-to from the exercise list. */
  fig?: string; how?: string[];
}
/** One stretch on one day, for its history. */
export interface StretchDone { date: string; id: string; sec?: number; reps?: number; sets: number; kg?: number; /** Reps entered for each set. */ each?: number[] }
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

/** More stretches to build routines from. They go beyond the basic set above. */
export const MORE_STRETCHES: Stretch[] = [
  { id: 'quad', n: 'Standing quad stretch', cue: 'Stand tall, bring one heel to your glute and keep the knees together.', sec: 30, sides: true },
  { id: 'triceps', n: 'Overhead triceps stretch', cue: 'Reach one hand down your back and ease the elbow in with the other.', sec: 30, sides: true },
  { id: 'side', n: 'Standing side bend', cue: 'Reach one arm overhead and lean away without twisting.', sec: 30, sides: true },
  { id: 'calf', n: 'Wall calf stretch', cue: 'Hands on the wall, one leg back. Back knee straight, heel down.', sec: 30, sides: true },
  { id: 'behind', n: 'Hands-behind-back chest opener', cue: 'Clasp your hands behind you, draw the shoulders back and lift gently.', sec: 30 },
  { id: 'upperback', n: 'Upper back reach', cue: 'Clasp your hands in front, round the upper back and reach away.', sec: 30 },
  { id: 'seatfold', n: 'Seated hamstring stretch', cue: 'Sit with your legs straight and hinge from the hips toward your feet.', sec: 40 },
  { id: 'butterfly', n: 'Butterfly stretch', cue: 'Soles together, sit tall and let the knees drop.', sec: 40 },
  { id: 'kneeschest', n: 'Knees to chest', cue: 'Lie on your back and hug both knees in.', sec: 30 },
  { id: 'figure4', n: 'Lying figure four', cue: 'On your back, ankle over the other knee. Pull the bottom leg toward you.', sec: 30, sides: true },
  { id: 'lyingham', n: 'Lying hamstring stretch', cue: 'On your back, hold one straight leg up and draw it toward you.', sec: 30, sides: true },
  { id: 'cobra', n: 'Cobra stretch', cue: 'Lie face down and press the chest up while the hips stay down.', sec: 30 },
  { id: 'puppy', n: 'Puppy pose', cue: 'From hands and knees, walk the hands out and sink the chest.', sec: 40 },
  { id: 'frog', n: 'Frog stretch', cue: 'Knees wide on hands and knees, then ease the hips back.', sec: 40 },
  { id: 'pigeon', n: 'Pigeon pose', cue: 'Front shin across, back leg long. Square the hips and settle.', sec: 40, sides: true },
  { id: 'prayer', n: 'Prayer wrist stretch', cue: 'Palms together at your chest, lower the hands while the palms stay pressed.', sec: 30 },
];

/** Gentle moves that wake a muscle up, counted in reps. They show the rehab figures. */
export const WAKERS: Stretch[] = [
  { id: 'bridge', n: 'Glute bridge', cue: 'On your back, feet flat. Squeeze the glutes and lift the hips, ribs down. Lower slowly.', sec: 30, reps: 12, rounds: 2, fig: 'x_glute_bridge' },
  { id: 'birddog', n: 'Bird dog', cue: 'On hands and knees. Reach one arm and the opposite leg long, hips level. Pause, then switch.', sec: 30, reps: 8, sides: true, fig: 'x_bird_dog' },
  { id: 'clamshell', n: 'Clamshell', cue: 'On your side, knees bent, feet together. Open the top knee without rolling the hips back.', sec: 30, reps: 12, sides: true, fig: 'x_clamshell' },
];

/** Body areas a person can pick, and the stretches for each, most useful first. The app builds the routine from these. */
export const AREAS: { id: string; n: string; ids: string[] }[] = [
  { id: 'neck', n: 'Neck', ids: ['neck', 'upperback', 'cross'] },
  { id: 'shoulders', n: 'Shoulders', ids: ['arms', 'cross', 'chest', 'triceps'] },
  { id: 'chest', n: 'Chest', ids: ['chest', 'behind', 'puppy'] },
  { id: 'upperback', n: 'Upper back', ids: ['catcow', 'upperback', 'child', 'side'] },
  { id: 'wrists', n: 'Arms and wrists', ids: ['wrists', 'prayer', 'triceps'] },
  { id: 'lowerback', n: 'Lower back', ids: ['catcow', 'child', 'kneeschest', 'birddog'] },
  { id: 'hips', n: 'Hips', ids: ['hipflex', 'pigeon', 'squat', 'clamshell'] },
  { id: 'glutes', n: 'Glutes', ids: ['figure4', 'pigeon', 'bridge', 'kneeschest'] },
  { id: 'hams', n: 'Hamstrings', ids: ['lyingham', 'seatfold', 'pike'] },
  { id: 'quads', n: 'Quads', ids: ['quad', 'hipflex', 'cobra'] },
  { id: 'inner', n: 'Inner thighs', ids: ['butterfly', 'frog', 'squat'] },
  { id: 'calves', n: 'Calves', ids: ['calf', 'pike', 'squat'] },
];
const AREA_MAX = 8;
/**
 * The routine for the areas a person picked. One area gets all of its stretches. Several share the room: each area's first
 * choice, then its second, and so on, so no area is left out and no stretch appears twice.
 */
export function areaRoutine(picked: string[]): { n: string; ids: string[] } | undefined {
  const areas = AREAS.filter(a => picked.includes(a.id));
  if (!areas.length) return undefined;
  const ids: string[] = [];
  for (let i = 0; i < 4; i++) for (const a of areas) { const id = a.ids[i]; if (id && !ids.includes(id) && ids.length < AREA_MAX) ids.push(id); }
  const names = areas.map(a => a.n);
  return { n: `${names.length > 2 ? `${names.length} areas` : names.join(' and ')} stretch`, ids };
}
/** A picked-areas routine has no saved copy: its route names the areas, as in "for-glutes-hams". */
export const areaRouteId = (picked: string[]) => `for-${AREAS.filter(a => picked.includes(a.id)).map(a => a.id).join('-')}`;

/** Ready-made routines, offered above the single muscles. */
export type RoutineId = 'full' | 'upper' | 'lower';
export const ROUTINES: Record<RoutineId, { n: string; ids: string[] }> = {
  full: { n: 'Full body stretch', ids: ['neck', 'chest', 'cross', 'wrists', 'catcow', 'child', 'hipflex', 'figure4', 'lyingham', 'quad', 'calf'] },
  upper: { n: 'Upper body stretch', ids: ['neck', 'arms', 'cross', 'chest', 'triceps', 'upperback', 'child', 'wrists'] },
  lower: { n: 'Lower body stretch', ids: ['hipflex', 'quad', 'lyingham', 'figure4', 'pigeon', 'butterfly', 'squat', 'calf'] },
};

export const findStretch = (id: string, own: Stretch[] = []) => STRETCHES.find(x => x.id === id) || MORE_STRETCHES.find(x => x.id === id) || WAKERS.find(x => x.id === id) || own.find(x => x.id === id);
export const routineOf = (id: string, mine: Routine[] = []): { n: string; ids: string[] } | undefined =>
  (Object.hasOwn(ROUTINES, id) ? ROUTINES[id as RoutineId] : id.startsWith('for-') ? areaRoutine(id.slice(4).split('-')) : mine.find(r => r.id === id));

/** A step of a routine: one stretch, one side of it and one round of it. Counted in reps when `reps` is set, otherwise timed. */
export interface Step { s: Stretch; side?: 'Left side' | 'Right side'; sec: number; reps?: number; round?: string }

export function steps(r: string, mine: Routine[] = [], own: Stretch[] = []): Step[] {
  const out: Step[] = [];
  for (const id of routineOf(r, mine)?.ids || []) {
    const s = findStretch(id, own);
    if (!s) continue;
    const rounds = s.rounds || 1;
    for (let i = 1; i <= rounds; i++) {
      const one: Step = { s, sec: s.reps ? 0 : s.sec, reps: s.reps, round: rounds > 1 ? `Set ${i} of ${rounds}` : undefined };
      if (s.sides) out.push({ ...one, side: 'Left side' }, { ...one, side: 'Right side' });
      else out.push(one);
    }
  }
  return out;
}

/** About how long a routine takes. A rep counts as three seconds. */
export const minutesOf = (r: string, mine: Routine[] = [], own: Stretch[] = []) => Math.max(1, Math.round(steps(r, mine, own).reduce((t, x) => t + (x.reps ? x.reps * 3 : x.sec), 0) / 60));

/** The body part a one-sided stretch is for, read from its name, so it can say "Left leg" rather than "Left side". */
export function partOf(name: string): 'leg' | 'arm' | 'side' {
  if (/bird ?dog|dead ?bug|side bend|neck|oblique|torso|rotation|twist/i.test(name)) return 'side';
  if (/\b(leg|knee|hip|quad|ham|calf|calves|glute|ankle|foot|feet|clam|pigeon|figure.?four|lunge|squat|sciatic|piriformis|adductor|groin|achilles|heel|toe)/i.test(name)) return 'leg';
  if (/\b(arm|shoulder|tricep|bicep|wrist|chest|elbow|forearm|pec|doorway|cross-body|finger|hand)/i.test(name)) return 'arm';
  return 'side';
}
/** "Left leg", "Right arm". */
export const sideName = (x: Step) => x.side?.replace('side', partOf(x.s.n));

/** Moves whose name says a weight is part of them, so the weight box is not "if you use any". */
export const needsWeight = (name: string) => /goblet|dumb ?bell|kettle ?bell|barbell|weighted/i.test(name);

/** "30 s", "10 reps × 3, each leg". */
export const doseOf = (s: Stretch) => `${s.reps ? repsText(s.reps) : `${s.sec} s`}${s.rounds && s.rounds > 1 ? ` × ${s.rounds}` : ''}${s.sides ? `, each ${partOf(s.n)}` : ''}`;

/** Days in a row with a stretch, counting back from today (or yesterday, if today is not done yet). */
export function stretchStreak(S: State, today = todayStr()): number {
  const days = new Set(S.stretch);
  let d = days.has(today) ? today : addDays(today, -1), n = 0;
  while (days.has(d)) { n++; d = addDays(d, -1); }
  return n;
}
