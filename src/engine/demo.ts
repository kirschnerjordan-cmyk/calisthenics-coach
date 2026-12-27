import demos from '../data/demos.json';
import lifts from '../data/lifts.json';
import { EX, skillDef } from './library';
import { guessKind, words, type Kind } from './skillbuild';
import type { State } from './types';

// Finds the figure for any exercise or skill step, including steps of skills people add themselves.
// It looks for the step's own exercise, then a move with the same name, then the closest name, then one of the same type.

const DEMOS = demos.ex as unknown as Record<string, { n?: string }>;
/** Moves whose figure shows something else. They say "No video yet" until their own figure is built. Empty today: every built-in move has its own. */
const NO_VIDEO = new Set<string>([]);
/** Figures of the weights library that are not in demos.json: id and lift name. Their captions are loaded when one is opened (see ui/Demo.tsx). */
const LIBRARY = new Map((lifts as unknown as string[][]).filter(l => l[4] && !Object.hasOwn(DEMOS, l[4])).map(l => [l[4], l[0]]).reverse() as [string, string][]);
export const inLibrary = (id: string) => LIBRARY.has(id);
export const hasDemo = (id: string | null | undefined): id is string => !!id && (Object.hasOwn(DEMOS, id) || LIBRARY.has(id)) && !NO_VIDEO.has(id);
export const demoName = (id: string) => DEMOS[id]?.n || EX[id]?.n || LIBRARY.get(id) || id;

export interface DemoPick { id: string; exact: boolean }

/** Words that say how much or how well, not which move. */
const EXTRA = new Set('band assisted slow negative clean easier easy version of in for with from each side both every rep second minute time set touch leave floor hand feet foot against up'.split(' '));
/** Other names for moves the app can show. */
const ALSO: Record<string, string[]> = {
  x_wipers: ['windshield wipers', 'windscreen wipers', 'full wipers'], x_wipers_bent: ['bent knee wipers'], x_headstand: ['headstand', 'head stand'], x_headstand_tuck: ['tucked headstand'],
  x_wall_walk: ['wall walk', 'wall climb'], x_dragon_squat: ['dragon squat'], x_superman: ['superman push up', 'flying push up', 'aztec push up', 'hands and feet leave the floor'], x_split: ['front split', 'splits'], x_split_blocks: ['split on blocks'], x_half_split: ['half split', 'hamstring stretch'],
  x_iron_cross: ['iron cross', 'ring cross'], x_cross_easy: ['band assisted cross', 'slow cross negatives'], x_victorian: ['victorian', 'victorian cross'], x_victorian_easy: ['band assisted victorian'],
  backflip: ['backflip', 'back flip', 'back tuck', 'back somersault'], frontflip: ['front flip', 'frontflip', 'front tuck'], full_twist: ['backflip 360', 'full twist'], layout_backflip: ['layout backflip', 'layout'], side_flip: ['side flip', 'sideflip'], aerial: ['aerial', 'aerial cartwheel'], cartwheel: ['cartwheel'], roundoff: ['round off', 'roundoff'], fwd_roll: ['forward roll', 'front roll', 'somersault'], back_roll: ['backward roll', 'back roll'], kip_up: ['kip up'], pullup_360: ['360 pull up'], clap_pullup: ['clap pull up', 'clapping pull up'], bar_pullover: ['bar pullover'], strict_pullup: ['pull up', 'pullup'], chinup: ['chin up'], pushup: ['push up', 'press up'], bar_dip: ['dip'], bw_squat: ['squat', 'air squat'], split_squat: ['lunge'], jump_squat: ['jump squat', 'squat jump'], tuck_jump: ['tuck jump'], step_up: ['step up'], bulgarian_squat: ['bulgarian', 'bulgarian split squat', 'rear foot elevated split squat'], cossack_squat: ['cossack squat', 'side lunge'], reverse_nordic: ['reverse nordic', 'reverse nordic curl'], sl_calf_raise: ['single leg calf raise', 'one leg calf raise'], sl_wall_sit: ['one leg wall sit'], horse_stance: ['horse stance'], pistol_squat: ['pistol'],
  aussie_row: ['row', 'inverted row', 'australian row', 'australian pull up', 'body row'], close_pullup: ['close grip pull up', 'narrow pull up'], wide_pullup: ['wide grip pull up', 'wide pull up'], flexed_hang: ['flexed arm hang', 'chin over bar hold'], hanging_lsit: ['hanging l sit'], full_fl: ['front lever'], full_bl: ['back lever'], full_planche: ['planche'], hs_balance: ['handstand'], whspu: ['handstand push up'], full_lsit: ['l sit'], v_sit: ['v sit'], human_flag: ['human flag', 'flag'],
  muscle_up: ['muscle up'], v_up: ['jackknife'], crunch: ['crunch', 'ab crunch'], situp: ['sit up'], bicycle_crunch: ['bicycle crunch', 'bicycle'], reverse_crunch: ['reverse crunch'], russian_twist: ['russian twist'], flutter_kicks: ['flutter kick'], mountain_climber: ['mountain climber'], tuck_up: ['tuck up'], arch_hold: ['arch hold', 'superman hold'], side_plank_dip: ['side plank dip', 'side plank hip dip'], star_plank: ['star side plank', 'star plank'], reverse_plank: ['reverse plank'], plank_tap: ['plank shoulder tap', 'shoulder tap'], long_plank: ['extended plank'], oblique_raise: ['hanging oblique raise'], straddle_lsit: ['straddle l sit'], back_bridge: ['back bridge', 'wheel pose', 'backbend'], middle_split: ['middle split', 'side split', 'straddle split'], pancake: ['pancake', 'pancake stretch'], incline_pushup: ['incline push up'], knee_pushup: ['knee push up'], hindu_pushup: ['hindu push up', 'dand'], spiderman_pushup: ['spiderman push up'], typewriter_pushup: ['typewriter push up'], tiger_pushup: ['tiger bend push up', 'sphinx push up'], ring_support: ['ring support'], lsit_dip: ['l sit dip'], maltese: ['maltese'], planche_press: ['planche press'], forearm_stand: ['forearm stand', 'pincha', 'elbow stand'], tiger_bend: ['tiger bend'], tuck_hs: ['tuck handstand'], crow_press: ['crow to handstand', 'crow press'], one_arm_fl: ['one arm front lever'], ice_cream_maker: ['ice cream maker'], bl_pullout: ['back lever pull out'], pseudo_pushup: ['pseudo planche push up'], hollow_hold: ['hollow body'], plank: ['plank'], side_plank: ['side plank'], hanging_leg_raise: ['leg raise'], hanging_knee_raise: ['knee raise'], dead_hang: ['hang', 'grip'], sl_glute_bridge: ['one leg glute bridge', 'single leg bridge'], nordic_curl: ['nordic', 'hamstring curl'],
  x_slr: ['slr', 'supine straight leg raise', 'lying straight leg raise', 'single straight leg raise'], x_nerve_slider: ['sciatic nerve slider', 'sciatic nerve glide', 'sciatic nerve floss', 'sciatic nerve flossing', 'supine nerve glide', 'supine sciatic nerve glide'],
  x_glute_bridge: ['supine bridge', 'hip bridge', 'floor bridge', 'supine glute bridge', 'butt lift bridge', 'double leg bridge', 'hip thrust'], x_bird_dog: ['birddog', 'quadruped bird dog'],
  x_sl_rdl: ['single leg romanian deadlift', 'one leg rdl', 'one leg romanian deadlift', 'single leg deadlift'], x_sl_rdl_3way: ['single leg romanian deadlift 3 way', 'single leg deadlift 3 way'], x_rdl: ['rdl', 'dumbbell rdl', 'dumbbell romanian deadlift'],
  x_goblet_squat: ['kettlebell goblet squat', 'dumbbell goblet squat'], x_calf_raise: ['standing calf raise', 'heel raise', 'standing heel raise'], x_wall_sit: ['wall squat hold'], x_dead_bug: ['deadbug'],
  x_side_leg_raise: ['side leg raise', 'side lying hip abduction'], x_clamshell: ['clam shell', 'clam'],
  stretch_hipflex: ['hip flexor stretch', 'kneeling hip flexor stretch', 'kneeling hip flexor'],
  stretch_quad: ['quad stretch', 'quadricep stretch'], stretch_triceps: ['overhead triceps', 'triceps stretch'], stretch_side: ['side bend stretch', 'standing lateral stretch'],
  stretch_calf: ['calf stretch', 'calf stretch hands against wall', 'standing gastrocnemius calf stretch'], stretch_behind: ['chest opener'], stretch_upperback: ['upper back stretch'],
  stretch_seatfold: ['seated floor hamstring stretch', 'seated forward fold'], stretch_butterfly: ['butterfly'], stretch_kneeschest: ['hug knees to chest'], stretch_figure4: ['figure four stretch', 'figure 4 stretch'],
  stretch_lyingham: ['lying hamstring'], stretch_cobra: ['cobra', 'cobra pose'], stretch_puppy: ['puppy pose'], stretch_frog: ['frog stretch pose'], stretch_pigeon: ['pigeon stretch'], stretch_prayer: ['prayer stretch'],
  stretch_arms: ['arm circles'], stretch_neck: ['neck circles', 'side neck stretch'], stretch_cross: ['cross body shoulder stretch', 'shoulder stretch'], stretch_pike: ['pike fold', 'standing pike fold', 'forward fold', 'pike stretch'], stretch_squat: ['deep squat', 'squat hold'], stretch_chest: ['chest stretch', 'doorway stretch'], stretch_catcow: ['cat cow'], stretch_child: ['child pose', 'childs pose'], stretch_wrists: ['wrist stretch'],
  sissy_squat: ['sissy squat', 'assisted sissy squats'], crow_pose: ['crow', 'frog stand'], elbow_lever: ['elbow lever'], pike_pushup: ['pike push up'], ab_wheel_knees: ['ab wheel', 'rollout'],
  wide_pushup: ['wide push up', 'wide grip push up'], diamond_pushup: ['diamond push up', 'close grip push up', 'triangle push up'], decline_pushup: ['decline push up', 'feet elevated push up'], clap_pushup: ['clap push up', 'clapping push up', 'plyo push up'], archer_pushup: ['archer push up'], one_arm_pushup: ['one arm push up', 'single arm push up'],
  one_arm_pullup: ['one arm pull up', 'single arm pull up'], weighted_pullup: ['weighted pull up'], negative_pullup: ['negative pull up'], c2b_pullup: ['chest to bar'], bench_dip: ['bench dip', 'chair dip', 'tricep dip'], oahs: ['one arm handstand'], hs_walk: ['handstand walk'], straddle_press: ['press to handstand', 'handstand press'],
};
const BY_KIND: Record<Kind, string> = { pull: 'strict_pullup', push: 'pushup', core: 'hollow_hold', legs: 'bw_squat', balance: 'hs_balance', stretch: 'stretch_pike', tricks: 'fwd_roll' };

/** Names above that only find the closest figure. They never count as the same move when a person types them. */
const LOOSE = 'bulgarian,row,bicycle,shoulder tap,hip thrust,hamstring curl,grip,leg raise,knee raise,hands and feet leave the floor';

const clean = (n: string) => words(n).filter(w => !/^\d+$/.test(w));
const NAMES: { id: string; w: string[] }[] = Object.keys(DEMOS).flatMap(id => [DEMOS[id].n || EX[id]?.n, ...(ALSO[id] || [])].filter((n): n is string => !!n).map(n => ({ id, w: clean(n) }))).filter(x => x.w.length);

const SAME_BUT_LOOSE = new Set(LOOSE.split(',').map(n => clean(n).join(' ')));

/** The move whose whole name appears in the text; the longest name wins. */
function byName(text: string): (DemoPick & { loose: boolean }) | null {
  const has = new Set(clean(text));
  let best: { id: string; w: string[] } | null = null;
  for (const x of NAMES) if (x.w.every(w => has.has(w)) && (!best || x.w.length > best.w.length)) best = x;
  if (!best) return null;
  const w = best.w;
  return { id: best.id, exact: [...has].every(t => w.includes(t) || EXTRA.has(t) || t.length < 2), loose: SAME_BUT_LOOSE.has(w.join(' ')) };
}

/** The figure for a step. Always finds one; `exact` is false when it shows a similar move instead of this one. */
export function demoFor(step: string, exId?: string | null, skill = '', kind?: Kind | null): DemoPick {
  if (hasDemo(exId)) return { id: exId, exact: true };
  const own = byName(step), whole = skill ? byName(skill) : null;
  const simpler = /\b(easier|easy version|halfway)\b/i.test(step) && !/easier/i.test(demoName(own?.id || ''));
  if (own?.exact) return { id: own.id, exact: !simpler };
  // "First clean dragon squat" and "Easier version of the move" are about the skill itself
  const pick = own && whole ? (words(step).length > 2 && !whole.exact ? own : whole.exact ? { ...whole, exact: !simpler } : own) : own || whole;
  if (pick) return { id: pick.id, exact: pick.exact };
  return { id: BY_KIND[kind || guessKind(step) || guessKind(skill) || 'core'], exact: false };
}

/** The figure for one step of a skill, whether it came with the app or was added by hand. Null when there is no video of that exact move yet. */
export function stepDemo(S: State, skillId: string, i: number): DemoPick | null {
  const d = skillDef(S, skillId), l = d?.levels[i];
  if (l && !l.ex?.length && l.pic !== undefined) return hasDemo(l.pic) ? { id: l.pic, exact: true } : null;
  // A near match is never shown in place of the move: no video is better than the wrong one.
  const pick = demoFor(l?.n || d?.n || '', l?.ex?.[0], d?.n);
  return pick.exact && hasDemo(pick.id) ? pick : null;
}

/** The figure that shows exactly this move, or null. Routines hold strength and rehab moves as well as stretches, so any figure counts. */
export function figureFor(name: string): string | null {
  const d = byName(name);
  return d?.exact && !d.loose ? d.id : null;
}
/** The figure for a stretch. Nothing similar is ever shown: a wrong picture could hurt someone in rehab. The name is always
 *  checked again, so a move saved before its figure existed gets the picture as soon as there is one. */
export function stretchDemo(id: string, name: string, fig?: string): DemoPick | null {
  if (hasDemo(`stretch_${id}`)) return { id: `stretch_${id}`, exact: true };
  const found = hasDemo(fig) ? fig : figureFor(name);
  return found ? { id: found, exact: true } : null;
}
