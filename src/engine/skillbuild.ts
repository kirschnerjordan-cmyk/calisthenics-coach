import { EX, SKILLS, exOf } from './library';
import type { Skill, SkillLevel, State } from './types';

// Works out the steps for a skill from its name alone. It looks for, in order: a skill in the library, an exercise
// that sits on one of its paths, and last a plan built from the type of movement.

const s = (ex: string, amount: number, n?: string, sets?: number): SkillLevel => {
  const time = EX[ex].t === 'time';
  return { n: n || `${EX[ex].n}: ${time ? `${amount} s` : amount}`, ex: [ex], c: { [time ? 'sec' : 'reps']: amount, ...(sets ? { sets } : {}) } };
};
const own = (n: string): SkillLevel => ({ n });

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

type Hit = { kind: 'skill'; id: string } | { kind: 'ex'; id: string };
const INDEX: { k: string; hit: Hit }[] = [
  ...Object.keys(SKILLS).map(id => ({ k: key(SKILLS[id].n), hit: { kind: 'skill', id } as Hit })),
  ...Object.keys(SKILLS).flatMap(id => (SKILLS[id].also || []).map(n => ({ k: key(n), hit: { kind: 'skill', id } as Hit }))),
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

export type Kind = 'pull' | 'push' | 'core' | 'legs' | 'balance' | 'stretch' | 'tricks';
export const KINDS: [Kind, string][] = [['pull', 'Pulling'], ['push', 'Pushing'], ['core', 'Core'], ['legs', 'Legs'], ['balance', 'Balance'], ['stretch', 'Flexibility'], ['tricks', 'Flips & tricks']];
const HINTS: [Kind, RegExp][] = [
  ['tricks', /flip|somersault|salto|cartwheel|handspring|aerial|tumbl|round ?off/],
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
  tricks: [s('fwd_roll', 10), s('back_roll', 8), s('jump_squat', 15), s('tuck_jump', 10), own('With a spotter on a soft mat'), own('On your own on a soft mat')],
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
