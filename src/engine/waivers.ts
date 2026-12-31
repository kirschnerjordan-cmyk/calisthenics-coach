import heavy from '../data/heavy.json';
import { skillDef } from './library';
import { findLift, LIFTS } from './lifts';
import { catOfExercise } from './myworkouts';
import { guessKind } from './skillbuild';
import { createStore, readJSON, writeJSON } from './tiny';
import type { State } from './types';

// The three questions that are asked once per account: before flips and tricks, before heavy lifts, and before a first progress photo.
// Answers are saved by cloud/waivers.ts. No age or date of birth is asked for or kept.

export type Risk = 'tricks' | 'heavy';
export type Waiver = Risk | 'photos18';

const OWN_RISK = 'I understand these risks and choose to do this at my own risk. I am 18 or older, or my parent or guardian has read this and agrees for me.';
/** When any wording here changes, raise its version here and in the database (private.confirmation_version, supabase/021). Everyone is then asked again. */
export const WAIVERS: Record<Waiver, { version: string; title: string; text: string; box: string }> = {
  tricks: { version: '1', title: 'Before you try flips and tricks', box: OWN_RISK, text: 'Flips and tricks can cause serious injury, including head, neck and spine injury, paralysis or death. Learn them with a qualified coach, on proper mats, with a spotter. FlexIQ cannot see you or check your form.' },
  heavy: { version: '1', title: 'Before you lift heavy', box: OWN_RISK, text: 'Heavy lifting can cause serious injury or death. Use safety bars or a spotter, check your equipment, and start light. FlexIQ cannot see you or check your form.' },
  photos18: { version: '1', title: 'Progress photos', box: 'I am 18 or older, and these photos are only of me. I will not upload nude or sexual photos.', text: 'Progress photos are for adults only.' },
};

// ---------- which moves are asked about ----------
/** Every lift that counts as heavy, by its name in the library (src/data/heavy.json). */
export const HEAVY = new Set<string>(Object.values(heavy).flat());
const HEAVY_FIGS = new Set(LIFTS.filter(l => HEAVY.has(l.n)).map(l => l.fig));
/** Warm-up moves that are filed with the tricks but are not one. */
const NOT_TRICKS = new Set(['stretch_squat', 'back_bridge', 'tuck_jump']);
/** A lift someone typed in themselves, that says it is one of the heavy ones. */
const heavyName = (n: string) => /\b(squats?|bench|dead ?lifts?|rdls?|overhead press|ohp|military press|push press|floor press|cleans?|snatch(es)?|jerks?|thrusters?|good ?mornings?|rack pulls?)\b/i.test(n)
  && !/\b(dumb ?bells?|dbs?|kettle ?bells?|kbs?|goblet|body ?weight|air|split|sissy|pistol|wall|jump|dips?|cables?|bands?|machine|leverage|curls?|rows?|flys?|flyes?)\b/i.test(n);

export const riskOfLift = (name: string): Risk[] => { const l = findLift(name); return (l ? HEAVY.has(l.n) : heavyName(name)) ? ['heavy'] : []; };
/** An exercise or figure id from the skill library. */
export const riskOfEx = (id: string | null | undefined): Risk[] => (!id ? [] : HEAVY_FIGS.has(id) ? ['heavy'] : catOfExercise(id) === 'tricks' && !NOT_TRICKS.has(id) ? ['tricks'] : []);
/** Outside the weights pages a plain "squat" is most often a bodyweight one, so it only counts when the name says it is loaded. */
const loaded = (n: string) => !/squat/i.test(n) || /\b(barbell|heavy|weighted|loaded)\b/i.test(n);
/** A move known by its name and maybe its figure, such as a skill or stretch someone added. */
export const riskOfMove = (name: string, fig?: string | null): Risk[] => all(riskOfEx(fig), loaded(name) ? riskOfLift(name) : [], guessKind(name) === 'tricks' ? ['tricks'] : []);
/** A whole skill: everything in Flips & tricks, and anyone's own skill that is a flip or a heavy lift. */
export function riskOfSkill(S: State, k: string): Risk[] {
  const d = skillDef(S, k);
  if (!d) return [];
  if (d.cat) return d.cat === 'tricks' ? ['tricks'] : [];
  return all(riskOfMove(d.n), ...d.levels.map(l => riskOfEx(l.ex?.[0] || l.pic)));
}
/** A workout: its exercises, and the skill or goals it is for. */
export function riskOfWorkout(S: State, kind: string, exIds: string[]): Risk[] {
  const skills = kind.startsWith('skill:') ? [kind.slice(6)] : S.sessions[kind]?.goals || [];
  return all(...exIds.map(riskOfEx), ...skills.map(k => riskOfSkill(S, k)));
}
export const all = (...lists: Risk[][]): Risk[] => [...new Set(lists.flat())];

// ---------- what this person has agreed to ----------
/** `kinds` holds the version agreed to. `checked`: the account's answers were looked up. `photos`: the database can save answers, so photos can be added. Off until it says so. */
interface Agreed { who: string | null; kinds: Partial<Record<Waiver, string>>; checked: boolean; photos: boolean }
export const agreed = createStore<Agreed>({ who: null, kinds: {}, checked: true, photos: false });
export const agreedKey = (who: string) => `calicoach-agreed-${who}`;

/** Called when another person's data is opened. A guest's answers are never written down, so they start over. */
export function openAgreed(who: string | null) {
  agreed.set({ who, kinds: who ? readJSON<Agreed['kinds'] | null>(agreedKey(who), null) || {} : {}, checked: !who, photos: false });
}
/** Notes answers that are safely saved. Accounts also keep them on this device, so being offline never blocks someone who agreed. */
export function remember(who: string | null, kinds: Agreed['kinds'], more: Partial<Agreed> = {}) {
  const cur = agreed.get();
  if (cur.who !== who) return;
  const next = { ...cur, ...more, kinds: { ...cur.kinds, ...kinds } };
  if (who) writeJSON(agreedKey(who), next.kinds);
  agreed.set(next);
}
export const hasAgreed = (k: Waiver, a: Agreed = agreed.get()) => a.kinds[k] === WAIVERS[k].version;
export const missing = (kinds: Risk[], a?: Agreed) => kinds.filter(k => !hasAgreed(k, a));

/** Something that waits for an answer: adding a lift, picking a goal. The app shows the question over whatever is open. */
export const asking = createStore<{ kinds: Risk[]; then: () => void } | null>(null);
/** Runs `then` right away when everything needed was agreed to, and otherwise asks first. */
export function ask(kinds: Risk[], then: () => void) { if (missing(kinds).length) asking.set({ kinds, then }); else then(); }
