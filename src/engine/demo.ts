import demos from '../data/demos.json';
import { EX, skillDef } from './library';
import { guessKind, words, type Kind } from './skillbuild';
import type { State } from './types';

// Finds the figure for any exercise or skill step, including steps of skills people add themselves.
// It looks for the step's own exercise, then a move with the same name, then the closest name, then one of the same type.

const DEMOS = demos.ex as unknown as Record<string, { n?: string }>;
export const hasDemo = (id: string | null | undefined): id is string => !!id && Object.hasOwn(DEMOS, id);
export const demoName = (id: string) => DEMOS[id]?.n || EX[id]?.n || id;

export interface DemoPick { id: string; exact: boolean }

/** Words that say how much or how well, not which move. */
const EXTRA = new Set('band assisted slow negative clean easier easy version of in for with from each side both every rep second minute time set touch leave floor hand feet foot against up'.split(' '));
/** Other names for moves the app can show. */
const ALSO: Record<string, string[]> = {
  x_wipers: ['windshield wipers', 'windscreen wipers', 'full wipers'], x_wipers_bent: ['bent knee wipers'], x_headstand: ['headstand', 'head stand'], x_headstand_tuck: ['tucked headstand'],
  x_wall_walk: ['wall walk', 'wall climb'], x_dragon_squat: ['dragon squat'], x_superman: ['superman push up', 'flying push up', 'aztec push up', 'hands and feet leave the floor'], x_split: ['front split', 'splits'], x_split_blocks: ['split on blocks'], x_half_split: ['half split', 'hamstring stretch'],
  x_iron_cross: ['iron cross', 'ring cross'], x_cross_easy: ['band assisted cross', 'slow cross negatives'], x_victorian: ['victorian', 'victorian cross'], x_victorian_easy: ['band assisted victorian'],
  strict_pullup: ['pull up', 'pullup'], chinup: ['chin up'], pushup: ['push up', 'press up', 'burpee'], bar_dip: ['dip'], bw_squat: ['squat', 'air squat', 'jump squat', 'box jump', 'wall sit'], split_squat: ['lunge', 'step up', 'bulgarian'], pistol_squat: ['pistol'],
  tuck_fl_row: ['row', 'inverted row', 'australian pull up', 'body row'], full_fl: ['front lever'], full_bl: ['back lever'], full_planche: ['planche'], hs_balance: ['handstand'], whspu: ['handstand push up'], full_lsit: ['l sit'], v_sit: ['v sit'], human_flag: ['human flag', 'flag'],
  muscle_up: ['muscle up'], v_up: ['sit up', 'crunch', 'jackknife'], hollow_hold: ['hollow body'], plank: ['plank'], side_plank: ['side plank'], hanging_leg_raise: ['leg raise'], hanging_knee_raise: ['knee raise'], dead_hang: ['hang', 'grip'], sl_glute_bridge: ['hip thrust', 'glute bridge'], nordic_curl: ['nordic', 'hamstring curl'],
  stretch_hipflex: ['hip flexor stretch', 'kneeling hip flexor stretch'], stretch_pike: ['pike fold', 'standing pike fold', 'forward fold', 'pike stretch'], stretch_squat: ['deep squat', 'squat hold'], stretch_chest: ['chest stretch', 'doorway stretch'], stretch_catcow: ['cat cow'], stretch_child: ['child pose'], stretch_wrists: ['wrist stretch'],
  sissy_squat: ['sissy squat', 'assisted sissy squats'], straddle_compression: ['pancake'], crow_pose: ['crow', 'frog stand'], elbow_lever: ['elbow lever'], pike_pushup: ['pike push up'], ab_wheel_knees: ['ab wheel', 'rollout'],
  wide_pushup: ['wide push up', 'wide grip push up'], diamond_pushup: ['diamond push up', 'close grip push up', 'triangle push up'], decline_pushup: ['decline push up', 'feet elevated push up'], clap_pushup: ['clap push up', 'clapping push up', 'plyo push up'], archer_pushup: ['archer push up'], one_arm_pushup: ['one arm push up', 'single arm push up'],
  one_arm_pullup: ['one arm pull up', 'single arm pull up'], weighted_pullup: ['weighted pull up'], negative_pullup: ['negative pull up'], c2b_pullup: ['chest to bar'], bench_dip: ['bench dip', 'chair dip', 'tricep dip'], oahs: ['one arm handstand'], hs_walk: ['handstand walk'], straddle_press: ['press to handstand', 'handstand press'],
};
const BY_KIND: Record<Kind, string> = { pull: 'strict_pullup', push: 'pushup', core: 'hollow_hold', legs: 'bw_squat', balance: 'hs_balance', stretch: 'stretch_pike' };

const clean = (n: string) => words(n).filter(w => !/^\d+$/.test(w));
const NAMES: { id: string; w: string[] }[] = Object.keys(DEMOS).flatMap(id => [DEMOS[id].n || EX[id]?.n, ...(ALSO[id] || [])].filter((n): n is string => !!n).map(n => ({ id, w: clean(n) }))).filter(x => x.w.length);

/** The move whose whole name appears in the text; the longest name wins. */
function byName(text: string): DemoPick | null {
  const has = new Set(clean(text));
  let best: { id: string; w: string[] } | null = null;
  for (const x of NAMES) if (x.w.every(w => has.has(w)) && (!best || x.w.length > best.w.length)) best = x;
  if (!best) return null;
  const w = best.w;
  return { id: best.id, exact: [...has].every(t => w.includes(t) || EXTRA.has(t) || t.length < 2) };
}

/** The figure for a step. Always finds one; `exact` is false when it shows a similar move instead of this one. */
export function demoFor(step: string, exId?: string | null, skill = '', kind?: Kind | null): DemoPick {
  if (hasDemo(exId)) return { id: exId, exact: true };
  const own = byName(step), whole = skill ? byName(skill) : null;
  const simpler = /\b(easier|easy version|halfway)\b/i.test(step) && !/easier/i.test(demoName(own?.id || ''));
  if (own?.exact) return simpler ? { ...own, exact: false } : own;
  // "First clean dragon squat" and "Easier version of the move" are about the skill itself
  const pick = own && whole ? (words(step).length > 2 && !whole.exact ? own : whole.exact ? { ...whole, exact: !simpler } : own) : own || whole;
  if (pick) return pick;
  return { id: BY_KIND[kind || guessKind(step) || guessKind(skill) || 'core'], exact: false };
}

/** The figure for one step of a skill, whether it came with the app or was added by hand. */
export function stepDemo(S: State, skillId: string, i: number): DemoPick {
  const d = skillDef(S, skillId), l = d?.levels[i];
  return demoFor(l?.n || d?.n || '', l?.ex?.[0], d?.n);
}

/** Body parts people name their own stretches after. */
const PARTS: [RegExp, string][] = [
  [/neck/, 'neck'], [/wrist|forearm/, 'wrists'], [/chest|\bpec|doorway/, 'chest'], [/cross body|rear delt/, 'cross'], [/hip flexor|couch|quad|half kneel/, 'hipflex'],
  [/hamstring|toe touch|forward fold/, 'pike'], [/cat|cow/, 'catcow'], [/child|\blat\b/, 'child'], [/squat|ankle|groin/, 'squat'], [/arm circle/, 'arms'],
];
/** The figure for a stretch. A person's own stretch only gets one when its name says what it is: a wrong picture could hurt someone in rehab. */
export function stretchDemo(id: string, name: string): DemoPick | null {
  if (hasDemo(`stretch_${id}`)) return { id: `stretch_${id}`, exact: true };
  const own = byName(name), n = clean(name).join(' ');
  if (own && (own.id.startsWith('stretch_') || own.id.startsWith('x_') || own.exact)) return own;
  const part = PARTS.find(([re]) => re.test(n));
  return part ? { id: `stretch_${part[1]}`, exact: false } : null;
}
