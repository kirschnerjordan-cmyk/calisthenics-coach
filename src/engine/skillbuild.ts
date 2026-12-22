import { EX, SKILLS, exOf } from './library';
import type { Skill, SkillLevel, State } from './types';

// Works out the steps for a skill from its name alone. It looks for, in order: a path the app already has, a known
// skill below, an exercise that sits on an existing path, and last a plan built from the type of movement.

const s = (ex: string, amount: number, n?: string, sets?: number): SkillLevel => {
  const time = EX[ex].t === 'time';
  return { n: n || `${EX[ex].n}: ${time ? `${amount} s` : amount}`, ex: [ex], c: { [time ? 'sec' : 'reps']: amount, ...(sets ? { sets } : {}) } };
};
const own = (n: string): SkillLevel => ({ n });

interface Recipe { n: string; also?: string[]; levels: SkillLevel[] }
const RECIPES: Recipe[] = [
  { n: 'Chin-up', levels: [s('dead_hang', 30), s('scap_pullup', 10), s('negative_pullup', 5, 'Slow negatives: 5'), s('chinup', 1, 'First chin-up'), s('chinup', 5), s('chinup', 10)] },
  { n: 'L-sit pull-up', levels: [s('strict_pullup', 5), s('hanging_knee_raise', 12), s('hanging_leg_raise', 8), s('lsit_pullup', 1, 'First L-sit pull-up'), s('lsit_pullup', 5)] },
  { n: 'Typewriter pull-up', levels: [s('strict_pullup', 5), s('strict_pullup', 10), s('archer_pullup', 3), s('archer_pullup', 6), s('typewriter_pullup', 1, 'First typewriter pull-up'), s('typewriter_pullup', 4)] },
  { n: 'Front lever pull-up', also: ['front lever row'], levels: [s('strict_pullup', 8), s('tuck_fl', 10), s('tuck_fl_row', 5), s('adv_tuck_fl', 10), s('straddle_fl', 5), s('full_fl', 3), s('fl_pullup', 1, 'First front lever pull-up'), s('fl_pullup', 3)] },
  { n: 'Front lever raise', levels: [s('active_hang', 30), s('hollow_hold', 30), s('tuck_fl', 10), s('adv_tuck_fl', 8), s('straddle_fl', 5), s('fl_raise', 1, 'First front lever raise'), s('fl_raise', 5)] },
  { n: 'Skin the cat', levels: [s('active_hang', 30), s('hanging_knee_raise', 10), s('german_hang', 10), s('skin_the_cat', 1, 'First skin the cat'), s('skin_the_cat', 5)] },
  { n: 'Toes to bar', levels: [s('active_hang', 30), s('hanging_knee_raise', 12), s('compression_lift', 10), s('hanging_leg_raise', 8), s('toes_to_bar', 1, 'First toes to bar'), s('toes_to_bar', 10)] },
  { n: 'Windshield wipers', also: ['windscreen wipers', 'hanging windshield wipers'], levels: [s('hanging_knee_raise', 12), s('hanging_leg_raise', 10), s('toes_to_bar', 5), s('tuck_fl', 10), own('Bent-knee wipers: 5 each side'), own('Full wipers: 5 each side')] },
  { n: 'Ring muscle-up', levels: [s('strict_pullup', 5), s('strict_pullup', 10), s('bar_dip', 10), s('c2b_pullup', 5), s('ring_dip', 5), s('mu_transition', 5), s('ring_muscle_up', 1, 'First ring muscle-up'), s('ring_muscle_up', 3)] },
  { n: 'Ring dip', levels: [s('pb_support', 30), s('negative_dip', 5), s('bar_dip', 5), s('bar_dip', 12), s('ring_dip', 1, 'First ring dip'), s('ring_dip', 8)] },
  { n: 'Straight bar dip', levels: [s('pb_support', 30), s('negative_dip', 5), s('bar_dip', 5), s('bar_dip', 10), s('straight_bar_dip', 1, 'First straight bar dip'), s('straight_bar_dip', 8)] },
  { n: 'Iron cross', also: ['ring cross', 'cross rings'], levels: [s('pb_support', 45), s('bar_dip', 15), s('ring_dip', 8), s('straight_arm_pulldown', 12), s('german_hang', 20), s('planche_lean', 30), own('Band-assisted cross: 10 s'), own('Slow cross negatives: 3'), own('Iron cross: 3 s')] },
  { n: 'Victorian', also: ['victorian cross'], levels: [s('bar_dip', 15), s('adv_tuck_fl', 15), s('straddle_fl', 8), s('full_fl', 10), s('full_bl', 10), own('Band-assisted Victorian: 8 s'), own('Victorian: 2 s')] },
  { n: 'Superman push-up', also: ['flying push up', 'aztec push up'], levels: [s('pushup', 25), s('pushup', 40), s('hollow_hold', 45), s('clap_pushup', 5), s('clap_pushup', 10), own('Hands and feet leave the floor: 3'), own('First superman push-up'), own('Superman push-ups: 5')] },
  { n: 'Shrimp squat', levels: [s('bw_squat', 20), s('split_squat', 10), s('box_pistol', 5), s('shrimp_squat', 1, 'First shrimp squat'), s('shrimp_squat', 5)] },
  { n: 'Dragon squat', levels: [s('bw_squat', 30), s('split_squat', 12), s('pistol_squat', 3), s('shrimp_squat', 3), own('Assisted dragon squat: 5'), own('First dragon squat')] },
  { n: 'Sissy squat', levels: [s('bw_squat', 20), s('split_squat', 12), own('Assisted sissy squats: 8'), s('sissy_squat', 1, 'First sissy squat'), s('sissy_squat', 10)] },
  { n: 'V-up', also: ['v ups', 'jackknife'], levels: [s('tuck_hollow', 30), s('hollow_hold', 30), s('lying_leg_raise', 12), s('v_up', 5), s('v_up', 15)] },
  { n: 'Standing ab wheel', also: ['ab wheel', 'ab wheel rollout', 'standing rollout', 'ab rollout'], levels: [s('plank', 60), s('hollow_hold', 30), s('ab_wheel_knees', 8), s('ab_wheel_knees', 15), s('ab_wheel_standing', 1, 'First standing rollout'), s('ab_wheel_standing', 5)] },
  { n: 'Plank', also: ['long plank', 'two minute plank'], levels: [s('plank', 30), s('plank', 60), s('hollow_hold', 30), s('plank', 120), s('plank', 180)] },
  { n: 'Hollow body', levels: [s('tuck_hollow', 20), s('tuck_hollow', 40), s('hollow_hold', 20), s('hollow_hold', 45), s('hollow_rocks', 15), s('hollow_hold', 60)] },
  { n: 'Bodyweight squat', also: ['squat', 'air squat'], levels: [s('bw_squat', 10), s('bw_squat', 20), s('split_squat', 10), s('bw_squat', 50)] },
  { n: 'Split squat', also: ['lunge', 'bulgarian split squat'], levels: [s('bw_squat', 20), s('split_squat', 8), s('split_squat', 12, undefined, 3), s('split_squat', 20)] },
  { n: 'Headstand', levels: [s('plank', 45), s('hollow_hold', 30), s('crow_pose', 15), s('pike_pushup', 5), own('Tucked headstand: 15 s'), own('Headstand: 30 s')] },
  { n: 'Wall walk', also: ['wall climb'], levels: [s('plank', 45), s('pushup', 10), s('pike_pushup', 8), s('wall_hs', 20), own('First wall walk'), own('Wall walks: 5')] },
  { n: 'Front split', also: ['splits', 'the split'], levels: [s('split_squat', 10), own('Kneeling hip flexor stretch: 60 s each side'), own('Standing pike fold: 60 s'), own('Half split: 60 s each side'), own('Front split on blocks: 45 s'), own('Front split: 30 s')] },
];

// ---------- matching ----------
const FILL = new Set(['a', 'an', 'the', 'my', 'full', 'first', 'strict', 'hold', 'learn', 'do', 'to', 'skill', 'exercise', 'progression', 'on', 'and', 'consecutive']);
/** "Dragon-Flags!" -> ["dragon", "flag"] */
export function words(name: string): string[] {
  const t = name.toLowerCase().replace(/\bhspu\b/g, 'handstand push up').replace(/\bbw\b/g, 'bodyweight').replace(/(pull|push|muscle|chin|sit|roll)[\s-]?(ups?|outs?)\b/g, '$1 $2')
    .replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean).map(w => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w === 'ups' ? 'up' : w));
  const kept = t.filter(w => !FILL.has(w));
  return kept.length ? kept : t;
}
const key = (name: string) => words(name).sort().join(' ');
function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

type Hit = { kind: 'skill'; id: string } | { kind: 'recipe'; r: Recipe } | { kind: 'ex'; id: string };
const INDEX: { k: string; hit: Hit }[] = [
  ...Object.keys(SKILLS).map(id => ({ k: key(SKILLS[id].n), hit: { kind: 'skill', id } as Hit })),
  ...RECIPES.flatMap(r => [r.n, ...(r.also || [])].map(n => ({ k: key(n), hit: { kind: 'recipe', r } as Hit }))),
  ...Object.keys(EX).filter(id => pathTo(id)).map(id => ({ k: key(EX[id].n), hit: { kind: 'ex', id } as Hit })),
];
/** The shortest existing path that leads to an exercise, cut off at that exercise. */
function pathTo(ex: string): SkillLevel[] | null {
  let best: SkillLevel[] | null = null;
  for (const sk of Object.values(SKILLS)) {
    const i = sk.levels.findIndex(l => l.ex?.[0] === ex);
    if (i >= 0 && (!best || Math.abs(i - 4) < Math.abs(best.length - 5))) best = sk.levels.slice(0, i + 1);
  }
  return best;
}

export type Kind = 'pull' | 'push' | 'core' | 'legs' | 'balance' | 'stretch';
export const KINDS: [Kind, string][] = [['pull', 'Pulling'], ['push', 'Pushing'], ['core', 'Core'], ['legs', 'Legs'], ['balance', 'Balance'], ['stretch', 'Flexibility']];
const HINTS: [Kind, RegExp][] = [
  ['stretch', /split|stretch|bridge|flexib|pancake|mobility/], ['balance', /handstand|headstand|balance|crow|frog|stand\b|walk/],
  ['legs', /squat|pistol|lunge|jump|calf|calve|leg|nordic|hamstring|glute|hip thrust|box/], ['pull', /pull|chin|row|hang|curl|climb|rope|lever|bar\b|lat/],
  ['push', /push|dip|press|planche|tricep|hspu|ring/], ['core', /ab\b|core|sit|plank|flag|raise|crunch|hollow|twist|v up/],
];
export const guessKind = (name: string): Kind | null => { const t = words(name).join(' '); return HINTS.find(([, re]) => re.test(t))?.[0] || null; };
const BASE: Record<Kind, SkillLevel[]> = {
  pull: [s('active_hang', 30), s('scap_pullup', 10), s('strict_pullup', 5), s('strict_pullup', 10)],
  push: [s('plank', 45), s('pushup', 15), s('pushup', 25), s('bar_dip', 8)],
  core: [s('plank', 60), s('hollow_hold', 30), s('hanging_knee_raise', 12), s('hanging_leg_raise', 8)],
  legs: [s('bw_squat', 20), s('split_squat', 12), s('box_pistol', 5)],
  balance: [s('plank', 45), s('hollow_hold', 30), s('crow_pose', 15), s('wall_hs', 30)],
  stretch: [own('Easy version: 30 s'), own('Easy version: 60 s'), own('Halfway position: 45 s')],
};
const tidy = (n: string) => { const t = n.trim().replace(/\s+/g, ' ').slice(0, 40); return t ? t[0].toUpperCase() + t.slice(1) : t; };

export type Built =
  | { from: 'path'; id: string; n: string; levels: SkillLevel[] }                       // the app already has this path
  | { from: 'known' | 'type'; n: string; levels: SkillLevel[]; kind?: Kind }            // steps written for this skill, or for its type
  | { from: 'ask' };                                                                     // nothing to go on: ask what type it is

/** Builds the steps for a skill name. `kind` is the person's own answer when the name says nothing. */
export function buildSteps(name: string, kind?: Kind | null): Built {
  const k = key(name), flat = k.replace(/ /g, '');
  let hit = INDEX.find(x => x.k === k)?.hit;
  if (!hit && flat.length >= 6) {
    const near = INDEX.map(x => ({ x, d: distance(flat, x.k.replace(/ /g, '')) })).sort((a, b) => a.d - b.d)[0];
    if (near && near.d <= (flat.length >= 9 ? 2 : 1)) hit = near.x.hit;
  }
  if (!kind) {
    if (hit?.kind === 'skill') return { from: 'path', id: hit.id, n: SKILLS[hit.id].n, levels: SKILLS[hit.id].levels };
    if (hit?.kind === 'recipe') return { from: 'known', n: hit.r.n, levels: hit.r.levels };
    if (hit?.kind === 'ex') return { from: 'known', n: EX[hit.id].n, levels: pathTo(hit.id)! };
  }
  const type = kind || guessKind(name);
  if (!type) return { from: 'ask' };
  const n = tidy(name), low = n.length > 32 ? 'the move' : n[0].toLowerCase() + n.slice(1);
  return { from: 'type', kind: type, n, levels: [...BASE[type], own(`Easier version of ${low}`.slice(0, 60)), own(`First clean ${low}`.slice(0, 60)), own(`${n}: 3 clean sets`.slice(0, 60))] };
}

/** Turns edited step names back into steps, keeping the exercise and target of every step that wasn't reworded. */
export function levelsFrom(names: string[], known: SkillLevel[]): SkillLevel[] {
  const pool = [...known];
  return names.map(n => { const i = pool.findIndex(l => l.n === n); return i >= 0 ? pool.splice(i, 1)[0] : { n }; });
}
/** The exercise whose demo belongs to a step, if it has one. */
export const stepEx = (S: State, l: SkillLevel) => (l.ex?.[0] && exOf(S, l.ex[0]).n !== l.ex[0] ? l.ex[0] : null);
export type NewSkill = Skill & { id: string };
